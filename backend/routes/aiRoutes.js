const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const Book = require('../models/Book');
const User = require('../models/User');

/**
 * POST /api/ai/chat
 * Body: { message: string, userId?: string }
 *
 * This route handles chat requests with enhanced book-finding capabilities.
 * Configuration (env):
 * - AI_PROVIDER: 'openrouter' | 'openai' | 'google' | 'mock' (default 'mock')
 * - OPENROUTER_API_KEY and optional OPENROUTER_MODEL for OpenRouter
 * - OPENAI_API_KEY and optional OPENAI_MODEL for OpenAI
 * - GOOGLE_API_KEY for Google Gemini
 */

// Helper function to detect if query is library-related
function isLibraryRelatedQuestion(query) {
  const libraryKeywords = [
    'book', 'books', 'read', 'reading', 'author', 'authors', 'novel', 'novels',
    'genre', 'genres', 'fiction', 'non-fiction', 'mystery', 'romance', 'fantasy',
    'science fiction', 'science-fiction', 'scifi', 'sci-fi', 'thriller', 'horror',
    'biography', 'autobiography', 'history', 'educational', 'fiction',
    'library', 'libraries', 'borrow', 'borrowing', 'return', 'returning',
    'available', 'availability', 'stock', 'copies', 'edition', 'editions',
    'recommend', 'recommendation', 'suggests', 'find', 'search', 'looking for',
    'parañaledge', 'parañaque', 'collection', 'catalog', 'catalogue',
    'shelf', 'shelves', 'publisher', 'published', 'publication',
    'bestseller', 'bestsellers', 'award', 'awards', 'prize',
    'pages', 'length', 'isbn', 'series', 'chapter',
    'filipiniana', 'reference', 'circulation', 'section', 'category'
  ];
  
  const queryLower = query.toLowerCase();
  return libraryKeywords.some(keyword => queryLower.includes(keyword));
}

// Helper function to detect and extract section/collection type
function extractCollectionType(query) {
  const queryLower = query.toLowerCase();
  
  // Check for specific collection types
  if (queryLower.includes('filipiniana')) return 'Filipiniana';
  if (queryLower.includes("children")) return "Children's";
  if (queryLower.includes('reference') || queryLower.includes('general')) return 'Reference & General';
  if (queryLower.includes('information technology') || queryLower.includes('it')) return 'Information Technology';
  if (queryLower.includes('reference')) return 'Reference';
  if (queryLower.includes('circulation')) return 'Circulation';
  
  return null;
}

// Helper function to search books in database
async function searchBooksInDB(query) {
  try {
    console.log(`[searchBooksInDB] Searching for: "${query}"`);
    
    const queryLower = query.toLowerCase();
    const isLibraryQuery = isLibraryRelatedQuestion(query);
    console.log(`[searchBooksInDB] Library-related query: ${isLibraryQuery}`);

    // PRIORITY 1: If user asks about total number of books, show ALL books (before collection filtering)
    if (queryLower.includes('how many') || queryLower.includes('total') || 
        queryLower.includes('count') || queryLower.includes('all books') ||
        queryLower.includes('entire collection') || queryLower.includes('everything')) {
      console.log('[searchBooksInDB] User asking for all/total books - fetching complete collection');
      const books = await Book.find({
        archived: false,
        availableStock: { $gt: 0 }
      }).select('title author year availableStock publisher location genre category collectionType subject').maxTimeMS(5000);
      console.log(`[searchBooksInDB] Found ${books.length} total books in collection`);
      return books;
    }
    
    // PRIORITY 2: Check if user is asking about a specific collection/section (only if not asking for total count)
    const collectionType = extractCollectionType(query);
    if (collectionType) {
      console.log(`[searchBooksInDB] Searching for entire ${collectionType} collection`);
      const sectionBooks = await Book.find({
        archived: false,
        collectionType: collectionType,
        availableStock: { $gt: 0 }
      }).select('title author year availableStock publisher location genre category collectionType subject').maxTimeMS(5000);
      console.log(`[searchBooksInDB] Found ${sectionBooks.length} books in ${collectionType} section`);
      return sectionBooks;
    }
    
    // If no query or very short, return all available books
    if (!query || query.trim().length < 2) {
      console.log('[searchBooksInDB] Empty query, fetching all available books');
      const books = await Book.find({
        archived: false,
        availableStock: { $gt: 0 }
      }).select('title author year availableStock publisher location genre category collectionType subject').maxTimeMS(5000);
      console.log(`[searchBooksInDB] Found ${books.length} books`);
      return books;
    }

    // If user asks for available books, show more available
    if (queryLower.includes('available') || queryLower.includes('what') || 
        queryLower.includes('show') || queryLower.includes('have') ||
        queryLower.includes('list')) {
      console.log('[searchBooksInDB] User asking for available books list');
      const books = await Book.find({
        archived: false,
        availableStock: { $gt: 0 }
      }).limit(50).select('title author year availableStock publisher location genre category collectionType subject').maxTimeMS(5000);
      return books;
    }

    // Multi-term search for flexible matching
    const searchTerms = query.toLowerCase().split(/\s+/).filter(t => t.length > 1);
    console.log(`[searchBooksInDB] Search terms: ${searchTerms.join(', ')}`);

    // For library queries, search more aggressively with higher limit
    const searchLimit = isLibraryQuery ? 50 : 25;

    // Search by title, author, publisher, genre, category, subject, and collectionType
    const orConditions = [];
    searchTerms.forEach(term => {
      orConditions.push({ title: { $regex: term, $options: 'i' } });
      orConditions.push({ author: { $regex: term, $options: 'i' } });
      orConditions.push({ publisher: { $regex: term, $options: 'i' } });
      orConditions.push({ genre: { $regex: term, $options: 'i' } });
      orConditions.push({ category: { $regex: term, $options: 'i' } });
      orConditions.push({ subject: { $regex: term, $options: 'i' } });
      orConditions.push({ collectionType: { $regex: term, $options: 'i' } });
    });

    const books = await Book.find({
      archived: false,
      $or: orConditions
    }).limit(searchLimit).select('title author year availableStock publisher location genre category collectionType subject').maxTimeMS(5000);

    console.log(`[searchBooksInDB] Initial search found ${books.length} books`);

    // If found results, prioritize available books
    if (books && books.length > 0) {
      return books.sort((a, b) => (b.availableStock || 0) - (a.availableStock || 0));
    }

    // If no results and it's a library query, try broader search with higher limit
    if (isLibraryQuery) {
      console.log('[searchBooksInDB] Library query with no results, trying broader search');
      const broadBooks = await Book.find({
        archived: false,
        availableStock: { $gt: 0 }
      }).limit(30).select('title author year availableStock publisher location genre category collectionType subject').maxTimeMS(5000);
      
      if (broadBooks && broadBooks.length > 0) {
        console.log(`[searchBooksInDB] Broad search found ${broadBooks.length} books`);
        return broadBooks;
      }
    }

    // If no results, try partial matching with higher limit
    console.log('[searchBooksInDB] No results from initial search, trying partial match');
    const partialBooks = await Book.find({
      archived: false,
      $or: [
        { title: { $regex: query, $options: 'i' } },
        { author: { $regex: query, $options: 'i' } },
        { category: { $regex: query, $options: 'i' } },
        { subject: { $regex: query, $options: 'i' } }
      ]
    }).limit(30).select('title author year availableStock publisher location genre category collectionType subject').maxTimeMS(5000);

    console.log(`[searchBooksInDB] Partial search found ${partialBooks ? partialBooks.length : 0} books`);
    return partialBooks || [];
  } catch (err) {
    console.error('[searchBooksInDB] Error:', err.message);
    return [];
  }
}

// Helper function to build system prompt with context
function buildSystemPrompt(books, isLibraryQuery = false) {
  let prompt = `You are a helpful AI assistant for Parañaledge Library.

YOUR PRIMARY ROLES:
1. Help users find books in our library and answer library-related questions
2. Answer general questions on any topic (like a regular AI assistant)

LIBRARY INFORMATION:
- Library Name: Parañaledge Library
- Location: Parañaque City
- Purpose: Comprehensive book collection for education and recreation
- Collections: Filipiniana, Reference, Circulation

LIBRARY BOOKS IN STOCK:
`;

  if (books && books.length > 0) {
    // Check if all books are from the same collection
    const collectionTypes = new Set(books.map(b => b.collectionType).filter(Boolean));
    const singleCollection = collectionTypes.size === 1 ? Array.from(collectionTypes)[0] : null;
    
    if (singleCollection) {
      prompt += `We currently have ${books.length} books in the ${singleCollection} section:\n\n`;
    } else {
      prompt += `We currently have ${books.length} books available:\n\n`;
    }
    
    books.forEach((book, i) => {
      const stock = book.availableStock || 0;
      const status = stock > 0 ? `✓ Available (${stock})` : `✗ Unavailable`;
      const author = book.author || 'Unknown';
      const year = book.year ? ` (${book.year})` : '';
      const genre = book.genre ? ` | Genre: ${book.genre}` : '';
      const location = book.location ? ` | Location: ${book.location}` : '';
      const collection = book.collectionType ? ` | Section: ${book.collectionType}` : '';
      const category = book.category ? ` | Category: ${book.category}` : '';
      prompt += `${i + 1}. "${book.title}" by ${author}${year} [${status}]${genre}${location}${collection}${category}\n`;
    });
  } else {
    prompt += isLibraryQuery 
      ? `(Currently no books match this specific search, but we have a great collection available)\n`
      : `(No books found matching this search)\n`;
  }

  prompt += `
IMPORTANT GUIDELINES:
- When users ask about BOOKS: ONLY mention books from the list above if they match their request
- When users ask about books NOT in the list: Be honest and suggest alternatives from our available inventory
- When users ask about BORROWING, AVAILABILITY, or LIBRARY SERVICES: Provide helpful information
- Always mention the book location, section, and availability status if showing books
- When users ask about specific sections (Filipiniana, Reference, Circulation): Show ALL books from that section
- When users ask general questions (not books/library): Feel free to answer normally
- Always be helpful, friendly, accurate, and professional
`;
  return prompt;
}

router.post('/chat', async (req, res) => {
  const { message } = req.body || {};
  if (!message) return res.status(400).json({ error: 'Missing message' });

  console.log(`[AI Chat] ✅ Received message: "${message}"`);
  console.log('[AI Chat] 🚀 Using smart database lookup with AI assistance');
  
  try {
    // Detect if this is a library-related question
    const isLibraryQuery = isLibraryRelatedQuestion(message);
    console.log(`[AI Chat] Library-related query: ${isLibraryQuery}`);

    // Always search for books relevant to the query
    console.log('[AI Chat] Searching books in database...');
    let contextBooks = [];
    // Search for relevant books
    contextBooks = await searchBooksInDB(message);
    console.log(`[AI Chat] Found ${contextBooks.length} context books`);

    const systemPrompt = buildSystemPrompt(contextBooks, isLibraryQuery);

    // Use the configured provider.
    const aiProvider = (process.env.AI_PROVIDER || 'mock').trim().toLowerCase();
    const openrouterApiKey = process.env.OPENROUTER_API_KEY;

    if (aiProvider === 'openrouter' && openrouterApiKey && !openrouterApiKey.includes('your_')) {
      console.log('[AI Chat] Attempting OpenRouter API...');
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      try {
        const openrouterRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openrouterApiKey}`,
            'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'http://localhost:3000',
            'X-OpenRouter-Title': process.env.OPENROUTER_APP_NAME || 'Paranaque Library Chatbot'
          },
          body: JSON.stringify({
            model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: message }
            ],
            max_tokens: 600,
            temperature: 0.7
          }),
          signal: controller.signal
        });

        if (!openrouterRes.ok) {
          const errorData = await openrouterRes.json().catch(() => ({}));
          throw new Error(`OpenRouter error (${openrouterRes.status}): ${errorData?.error?.message || 'Unknown API error'}`);
        }

        const openrouterData = await openrouterRes.json();
        const reply = openrouterData?.choices?.[0]?.message?.content?.trim();
        if (!reply) throw new Error('Empty response from OpenRouter');

        console.log('[OpenRouter] Successfully got response');
        return res.json({ reply, provider: 'openrouter', books: contextBooks });
      } catch (err) {
        console.error('[OpenRouter] Error:', err.message);
        console.warn('[OpenRouter] Falling back to mock mode with real library data');
      } finally {
        clearTimeout(timeout);
      }
    } else if (aiProvider === 'openrouter') {
      console.warn('[OpenRouter] AI_PROVIDER is openrouter but OPENROUTER_API_KEY is missing; using mock mode');
    }

    const openaiApiKey = process.env.OPENAI_API_KEY;

    if (aiProvider === 'openai' && openaiApiKey && !openaiApiKey.includes('your_')) {
      console.log('[AI Chat] Attempting OpenAI API...');
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      try {
        const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openaiApiKey}`
          },
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: message }
            ],
            max_tokens: 600,
            temperature: 0.7
          }),
          signal: controller.signal
        });
        clearTimeout(timeout);

        if (!openaiRes.ok) {
          const errorData = await openaiRes.json().catch(() => ({}));
          throw new Error(`OpenAI error (${openaiRes.status}): ${errorData?.error?.message || 'Unknown API error'}`);
        }

        const openaiData = await openaiRes.json();
        const reply = openaiData?.choices?.[0]?.message?.content?.trim();
        if (!reply) throw new Error('Empty response from OpenAI');

        console.log('[OpenAI] Successfully got response');
        return res.json({ reply, provider: 'openai', books: contextBooks });
      } catch (err) {
        clearTimeout(timeout);
        console.error('[OpenAI] Error:', err.message);
        console.warn('[OpenAI] Falling back to mock mode with real library data');
      }
    } else if (aiProvider === 'openai') {
      console.warn('[OpenAI] AI_PROVIDER is openai but OPENAI_API_KEY is missing; using mock mode');
    }

    // Google remains available when explicitly selected.
    const googleApiKey = process.env.GOOGLE_API_KEY;
    
    if (aiProvider === 'google' && googleApiKey && !googleApiKey.includes('your_')) {
      console.log('[AI Chat] 🚀 Attempting Google Gemini API...');
      console.log('[Google] API Key configured:', !!googleApiKey);
      console.log('[Google] Books in context:', contextBooks.length);
      try {
        // Add abort timeout
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000); // 8 second timeout
        
        const googleRes = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key=${googleApiKey}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `${systemPrompt}\n\nUser question: ${message}`
                  }
                ]
              }
            ],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 600,
            }
          }),
          signal: controller.signal
        });
        
        clearTimeout(timeout);

        console.log('[Google] Response status:', googleRes.status);

        if (!googleRes.ok) {
          const errorData = await googleRes.json();
          console.error('[Google] ❌ API error:', errorData);
          throw new Error(`Google error: ${errorData?.error?.message || 'Unknown error'}`);
        }

        const googleData = await googleRes.json();
        console.log('[Google] Response received');
        const reply = googleData?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response from Google Gemini';
        
        if (reply && reply.length > 0) {
          console.log('[Google] ✅ Successfully got response from Google Gemini');
          return res.json({ reply, provider: 'google', books: contextBooks });
        } else {
          throw new Error('Empty response from Google Gemini');
        }
      } catch (err) {
        console.error('[Google] ❌ Error:', err.message);
        console.warn('[Google] ⚠️  Google Gemini failed, falling back to mock mode with real library data');
      }
    } else {
      console.log('[AI Chat] 📚 Using Mock Mode (Google API not configured)');
    }

    // Try Groq AI (if enabled) - with timeout
    const groqApiKey = process.env.GROQ_API_KEY;
    const useGroq = process.env.USE_GROQ === 'true'; // Explicitly enable with env var
    
    if (useGroq && groqApiKey && !groqApiKey.includes('your_')) {
      console.log('[AI Chat] 🚀 Attempting Groq AI with 5 second timeout...');
      console.log('[Groq] API Key configured:', !!groqApiKey);
      console.log('[Groq] Books in context:', contextBooks.length);
      try {
        // Add abort timeout
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000); // 5 second timeout
        
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${groqApiKey}`
          },
          body: JSON.stringify({
            model: process.env.GROQ_MODEL || 'llama-3.3-70b-specdec',  // Use env var for model
            messages: [
              { 
                role: 'system', 
                content: systemPrompt  // This includes all the book context!
              },
              { 
                role: 'user', 
                content: message 
              }
            ],
            max_tokens: 600,
            temperature: 0.7
          }),
          signal: controller.signal
        });
        
        clearTimeout(timeout);

        console.log('[Groq] Response status:', groqRes.status);

        if (!groqRes.ok) {
          const errorData = await groqRes.json();
          console.error('[Groq] ❌ API error:', errorData);
          throw new Error(`Groq error: ${errorData?.error?.message || 'Unknown error'}`);
        }

        const groqData = await groqRes.json();
        console.log('[Groq] Response received');
        const reply = groqData?.choices?.[0]?.message?.content || 'No response from Groq';
        
        if (reply && reply.length > 0) {
          console.log('[Groq] ✅ Successfully got response from Groq AI');
          return res.json({ reply, provider: 'groq', books: contextBooks });
        } else {
          throw new Error('Empty response from Groq');
        }
      } catch (err) {
        console.error('[Groq] ❌ Error:', err.message);
        console.warn('[Groq] ⚠️  Groq failed, falling back to mock mode with real library data');
      }
    }

    // DEFAULT: Mock provider with REAL book context from database
    // This is reliable, fast, and always works!
    console.log('[AI Chat] 📚 Using mock provider (searches your real library database)');
    let mockReply = '';
    
    if (contextBooks && contextBooks.length > 0) {
      console.log(`[AI Chat] Generating reply with ${contextBooks.length} books`);
      mockReply = `Welcome to Parañaledge Library.\n\n`;
      
      // If there are many books, show summary and limit display
      const MAX_BOOKS_TO_SHOW = 15; // Show max 15 books in chat to avoid truncation
      const totalFound = contextBooks.length;
      const booksToShow = contextBooks.slice(0, MAX_BOOKS_TO_SHOW);
      const hasMore = totalFound > MAX_BOOKS_TO_SHOW;
      
      if (hasMore) {
        mockReply += `📚 FOUND ${totalFound} BOOKS (showing first ${booksToShow.length})\n`;
      } else {
        mockReply += `📚 AVAILABLE BOOKS (${totalFound} found)\n`;
      }
      mockReply += `${'='.repeat(70)}\n\n`;
      
      booksToShow.forEach((book, index) => {
        const stock = book.availableStock || 0;
        const status = stock > 0 ? `✓ (${stock})` : `✗ Out`;
        const author = book.author || 'Unknown Author';
        const year = book.year ? ` (${book.year})` : '';
        
        mockReply += `${index + 1}. "${book.title}" by ${author}${year} [${status}]\n`;
      });
      
      mockReply += `\n${'='.repeat(70)}\n`;
      
      // If there are more books, let user know they can ask for specific ones
      if (hasMore) {
        mockReply += `\n📖 ${totalFound - booksToShow.length} more books available!\n`;
        mockReply += `Try searching by:\n`;
        mockReply += `  • Author name (e.g., "books by [author]")\n`;
        mockReply += `  • Genre/Subject (e.g., "history books")\n`;
        mockReply += `  • Title keywords (e.g., "programming")\n`;
      } else {
        mockReply += `Would you like more information about any of these books?`;
      }
    } else {
      // If no books found, do a general search to show what's available
      const allBooks = await Book.find({ archived: false, availableStock: { $gt: 0 } }).limit(8).select('title author year availableStock');
      if (allBooks && allBooks.length > 0) {
        mockReply = `Your search did not match exactly, but here are available books in our library:\n\n`;
        mockReply += `AVAILABLE BOOKS (${allBooks.length} shown)\n`;
        mockReply += `${'='.repeat(70)}\n\n`;
        
        allBooks.forEach((book, index) => {
          const stock = book.availableStock || 0;
          const author = book.author || 'Unknown Author';
          const year = book.year ? ` (${book.year})` : '';
          
          mockReply += `${index + 1}. TITLE: "${book.title}"\n`;
          mockReply += `   AUTHOR: ${author}${year}\n`;
          mockReply += `   AVAILABILITY: ${stock} in stock\n\n`;
        });
        
        mockReply += `${'='.repeat(70)}\n`;
        mockReply += `Please try searching for a specific author, title, or genre.`;
      } else {
        mockReply = `I can assist you in finding books in our library. Please search for a specific title, author name, or genre.`;
      }
    }
    
    console.log('[AI Chat] Sending response with mock reply');
    return res.json({ reply: mockReply, books: contextBooks });
  } catch (err) {
    console.error('[AI Chat] Error:', err.message);
    console.error('[AI Chat] Stack:', err.stack);
    return res.status(500).json({ error: 'AI request failed', details: err.message });
  }
});

/**
 * POST /api/ai/recommend
 * Body: { borrowedBooks: array of book objects, limit: number (default 6) }
 * 
 * Uses intelligent content analysis for smart book recommendations based on:
 * - DDC classification matching (call numbers)
 * - Subject/keyword similarity
 * - Genre and category alignment
 * - Author and publisher patterns
 * - Recency and popularity
 */
router.post('/recommend', async (req, res) => {
  try {
    const { borrowedBooks = [], limit = 6 } = req.body;

    if (!borrowedBooks || borrowedBooks.length === 0) {
      return res.json({ recommendations: [] });
    }

    // Get all available books
    const allBooks = await Book.find({ archived: false });
    const borrowedIds = new Set(borrowedBooks.map(b => (b.bookId?._id || b.bookId)?.toString()));
    const availableBooks = allBooks.filter(b => !borrowedIds.has(b._id?.toString()));

    // Extract user preference patterns
    const userProfile = extractUserProfile(borrowedBooks);

    // Score all available books based on multiple factors
    const scoredBooks = availableBooks.map(book => {
      const score = calculateRecommendationScore(book, userProfile, borrowedBooks);
      return { book: book.toObject(), score };
    });

    // Sort by score (highest first) then by image availability
    scoredBooks.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const aHasImage = a.book.image ? 1 : 0;
      const bHasImage = b.book.image ? 1 : 0;
      return bHasImage - aHasImage;
    });

    // Take top recommendations
    const recommendations = scoredBooks.slice(0, limit).map(s => s.book);

    console.log('❯ Enhanced Recommendations:', recommendations.map(r => ({
      title: r.title,
      score: (scoredBooks.find(s => s.book._id.toString() === r._id.toString())?.score || 0).toFixed(2),
      author: r.author,
      subject: r.subject,
      ddc: r.callNumber
    })));

    res.json({
      recommendations,
      reasoning: `Personalized based on ${userProfile.genres.size} genres, ${userProfile.subjects.size} subjects, and ${userProfile.authors.size} authors you enjoy.`
    });
  } catch (err) {
    console.error('Recommendation error:', err);
    return res.status(500).json({ error: 'Recommendation failed', details: err.message });
  }
});

/**
 * Extract user preference profile from their borrowing history
 */
function extractUserProfile(borrowedBooks) {
  const profile = {
    genres: new Set(),
    categories: new Set(),
    subjects: new Set(),
    authors: new Set(),
    publishers: new Set(),
    ddcClassifications: new Set(),
    keywords: new Map(),
    avgYear: 0,
    totalBooks: borrowedBooks.length
  };

  const years = [];

  borrowedBooks.forEach(b => {
    const book = b.bookId || b;
    
    if (book.genre) profile.genres.add(book.genre.toLowerCase());
    if (book.category) profile.categories.add(book.category.toLowerCase());
    if (book.subject) {
      // Extract keywords from subject
      const keywords = book.subject.toLowerCase().split(/[,;\/]/).map(k => k.trim());
      keywords.forEach(kw => {
        if (kw) profile.keywords.set(kw, (profile.keywords.get(kw) || 0) + 1);
        profile.subjects.add(kw);
      });
    }
    if (book.author) profile.authors.add(book.author.toLowerCase());
    if (book.publisher) profile.publishers.add(book.publisher.toLowerCase());
    
    // Extract DDC classification from call number (first 3 digits usually)
    if (book.callNumber) {
      const ddc = book.callNumber.substring(0, 3);
      profile.ddcClassifications.add(ddc);
    }
    
    if (book.year) years.push(book.year);
  });

  profile.avgYear = years.length > 0 ? Math.round(years.reduce((a, b) => a + b, 0) / years.length) : 2020;

  return profile;
}

/**
 * Calculate relevance score for a book based on user profile
 * Higher score = better recommendation
 */
function calculateRecommendationScore(book, userProfile, borrowedBooks) {
  let score = 0;

  const bookGenre = (book.genre || '').toLowerCase();
  const bookCategory = (book.category || '').toLowerCase();
  const bookSubject = (book.subject || '').toLowerCase();
  const bookAuthor = (book.author || '').toLowerCase();
  const bookPublisher = (book.publisher || '').toLowerCase();
  const bookDdc = book.callNumber ? book.callNumber.substring(0, 3) : '';

  // 1. SUBJECT/KEYWORD MATCHING (Weight: 35%)
  if (book.subject) {
    const subjectKeywords = book.subject.toLowerCase().split(/[,;\/]/).map(k => k.trim());
    let matchingKeywords = 0;
    subjectKeywords.forEach(kw => {
      if (userProfile.keywords.has(kw)) {
        matchingKeywords += userProfile.keywords.get(kw);
      }
    });
    score += Math.min(matchingKeywords * 8, 35);
  }

  // 2. DDC CLASSIFICATION MATCHING (Weight: 25%)
  if (bookDdc && userProfile.ddcClassifications.has(bookDdc)) {
    score += 25;
  } else if (bookDdc) {
    // Partial credit for similar DDC class (first digit match)
    const bookDdcClass = bookDdc.charAt(0);
    const hasSimilarDdc = Array.from(userProfile.ddcClassifications).some(ddc => ddc.charAt(0) === bookDdcClass);
    if (hasSimilarDdc) score += 12;
  }

  // 3. GENRE/CATEGORY MATCHING (Weight: 20%)
  if (userProfile.genres.has(bookGenre) || userProfile.categories.has(bookCategory)) {
    score += 20;
  } else if (userProfile.genres.size > 0 || userProfile.categories.size > 0) {
    // Partial credit if no exact match but user has preferences
    score += 5;
  }

  // 4. AUTHOR & PUBLISHER PATTERNS (Weight: 12%)
  if (userProfile.authors.has(bookAuthor)) {
    score += 12;
  } else if (userProfile.publishers.has(bookPublisher)) {
    score += 8;
  }

  // 5. RECENCY & POPULARITY (Weight: 8%)
  const yearDifference = Math.abs(book.year - userProfile.avgYear);
  if (yearDifference <= 5) {
    score += 8; // Recent books similar to user's preference era
  } else if (yearDifference <= 15) {
    score += 4;
  }

  // BONUS: Has image for better display (+3)
  if (book.image) {
    score += 3;
  }

  // BONUS: Diversity boost - if not from exact same category as most borrowed
  const mostCommonCategory = getMostCommonValue(userProfile.categories);
  if (mostCommonCategory && bookCategory !== mostCommonCategory) {
    score += 2; // Encourage reading different genres
  }

  return Math.min(score, 100); // Cap at 100
}

/**
 * Helper: Get the most common value from a Set (by frequency)
 */
function getMostCommonValue(valueSet) {
  if (valueSet.size === 0) return null;
  return Array.from(valueSet)[0];
}

module.exports = router;
