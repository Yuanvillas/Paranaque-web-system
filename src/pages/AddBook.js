import React, { useState, useEffect } from "react";
import logo from "../imgs/liblogo.png";
import bookSubjects from "../data/bookSubjects.json";
import cutterSanbornTable from "../data/cutterSanbornTable.json";
import API_BASE_URL from "../config/api";

// Library Call Number Utility (mirrored from backend)
// Format: COLLECTION.DDC AUTHOR-CUTTER+TITLE-MARK YEAR

// Author Cutter-Sanborn lookup is provided by src/data/cutterSanbornTable.json
const normalizedCutterTable = new Map(
  Object.entries(cutterSanbornTable).map(([key, value]) => [
    key.toLowerCase().replace(/[^a-z]/gi, ''),
    value
  ])
);
// Get cutter number from author's last name using Cutter Sanborn table
const getAuthorCutter = (author) => {
  if (!author) return 'UNK';
  
  const trimmedAuthor = author.trim();
  if (!trimmedAuthor) return 'UNK';

  const authorWords = trimmedAuthor.replace(/[,.]/g, '').trim().split(/\s+/);
  let surnamePart = trimmedAuthor.includes(',')
    ? trimmedAuthor.split(',')[0]
    : authorWords.pop() || '';
  if (!trimmedAuthor.includes(',')) {
    const compoundStarts = ['dela', 'de la', 'del', 'san', 'santa', 'mac', 'mc'];
    const normalizedWords = authorWords.map(word => word.toLowerCase());
    for (const start of compoundStarts) {
      const startWords = start.split(' ');
      const startIndex = normalizedWords.length - startWords.length;
      if (startIndex >= 0 && normalizedWords.slice(startIndex).join(' ') === start) {
        surnamePart = [...authorWords.slice(startIndex), surnamePart].join('');
        break;
      }
    }
  }
  const lastName = surnamePart.toLowerCase().replace(/[^a-z]/gi, '');
  if (lastName.length === 0) return 'UNK';
  
  const firstLetter = lastName.charAt(0).toUpperCase();
  const isVowel = 'AEIOU'.includes(firstLetter);
  const prefixLength = isVowel ? 2 : 1;
  const cutterPrefix = lastName.substring(0, prefixLength);
  for (let i = Math.min(lastName.length, 20); i >= prefixLength; i--) {
    const searchPrefix = lastName.substring(0, i);
    const cutterNumber = normalizedCutterTable.get(searchPrefix);
    if (cutterNumber !== undefined) {
      return `${cutterPrefix.toUpperCase()}${cutterNumber}`;
    }
  }

  return `${cutterPrefix.toUpperCase()}000`;
};

const getTitleMark = (title) => {
  if (!title) return '';

  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';

  let titleWord = words[0];
  if (['a', 'an', 'the'].includes(titleWord.replace(/[^a-z]/gi, '').toLowerCase()) && words.length > 1) {
    titleWord = words[1];
  }

  const firstLetter = titleWord.match(/[a-z]/i)?.[0];
  return firstLetter ? firstLetter.toLowerCase() : '';
};

export const generateLibraryCallNumber = (collectionType, subject, author, title, year) => {
  const DDC_MAPPING = {
    '000 Computer science, knowledge & systems': '000',
    '010 Bibliographies': '010',
    '020 Library & information sciences': '020',
    '030 Encyclopedias & books of facts': '030',
    '050 Magazines, journals & serials': '050',
    '060 Associations, organizations & museums': '060',
    '070 News media, journalism & publishing': '070',
    '080 Quotations': '080',
    '090 Manuscripts & rare books': '090',
    '100 Philosophy': '100',
    '110 Metaphysics': '110',
    '120 Epistemology': '120',
    '130 Parapsychology & occultism': '130',
    '140 Philosophical schools of thought': '140',
    '150 Psychology': '150',
    '160 Logic': '160',
    '170 Ethics': '170',
    '180 Ancient, medieval & eastern philosophy': '180',
    '190 Modern western philosophy': '190',
    '200 Religion': '200',
    '210 Philosophy & theory of religion': '210',
    '220 The Bible': '220',
    '230 Christianity & Christian theology': '230',
    '240 Christian practice & observance': '240',
    '250 Christian pastoral practice & religious orders': '250',
    '260 Christian organization, social work & worship': '260',
    '270 History of Christianity': '270',
    '280 Christian denominations': '280',
    '290 Other religions': '290',
    '300 Social sciences, sociology & anthropology': '300',
    '310 Statistics': '310',
    '320 Political science': '320',
    '330 Economics': '330',
    '340 Law': '340',
    '350 Public administration & military science': '350',
    '360 Social problems & social services': '360',
    '370 Education': '370',
    '380 Commerce, communications & transportation': '380',
    '390 Customs, etiquette & folklore': '390',
    '400 Language': '400',
    '410 Linguistics': '410',
    '420 English & Old English languages': '420',
    '430 German & related languages': '430',
    '440 French & related languages': '440',
    '450 Italian, Romanian & related languages': '450',
    '460 Spanish & Portuguese languages': '460',
    '470 Latin & Italic languages': '470',
    '480 Classical & modern Greek languages': '480',
    '490 Other languages': '490',
    '500 Science': '500',
    '510 Mathematics': '510',
    '520 Astronomy': '520',
    '530 Physics': '530',
    '540 Chemistry': '540',
    '550 Earth sciences & geology': '550',
    '560 Fossils & prehistoric life': '560',
    '570 Life sciences; biology': '570',
    '580 Plants (Botany)': '580',
    '590 Animals (Zoology)': '590',
    '600 Technology': '600',
    '610 Medicine & health': '610',
    '620 Engineering': '620',
    '630 Agriculture': '630',
    '640 Home & family management': '640',
    '650 Management & public relations': '650',
    '660 Chemical engineering': '660',
    '670 Manufacturing': '670',
    '680 Manufacture for specific uses': '680',
    '690 Building & construction': '690',
    '700 Arts': '700',
    '710 Landscaping & area planning': '710',
    '720 Architecture': '720',
    '730 Sculpture, ceramics & metalwork': '730',
    '740 Drawing & decorative arts': '740',
    '750 Painting': '750',
    '760 Graphic arts': '760',
    '770 Photography & computer art': '770',
    '780 Music': '780',
    '790 Sports, games & entertainment': '790',
    '800 Literature, rhetoric & criticism': '800',
    '810 American literature in English': '810',
    '820 English & Old English literatures': '820',
    '830 German & related literatures': '830',
    '840 French & related literatures': '840',
    '850 Italian, Romanian & related literatures': '850',
    '860 Spanish & Portuguese literatures': '860',
    '870 Latin & Italic literatures': '870',
    '880 Classical & modern Greek literatures': '880',
    '890 Other literatures': '890',
    '900 History': '900',
    '910 Geography & travel': '910',
    '920 Biography & genealogy': '920',
    '930 History of ancient world (to ca. 499)': '930',
    '940 History of Europe': '940',
    '950 History of Asia': '950',
    '960 History of Africa': '960',
    '970 History of North America': '970',
    '980 History of South America': '980',
    '990 History of other areas': '990',
    // Legacy support for existing entries
    'Science': '500', 'Math': '510', 'Filipino': '820', 'English': '820',
    'Fiction': '800', 'History': '900', 'Biography': '920', 'Technology': '600',
    'Medicine': '610', 'Philosophy': '100', 'Psychology': '150',
    'Social Sciences': '300', 'Religion': '200', 'Art': '700', 'Music': '780',
    'Sports': '790'
  };
  
  // Get DDC code
  const ddcCode = /^(\d{3}(?:\.\d+)*)\b/.exec(subject || '')?.[1] || DDC_MAPPING[subject] || '000';
  
  // Get collection type prefix
  const prefixMap = {
    'Filipiniana': 'F',
    "Children's": 'CH',
    'Children': 'CH',
    'Reference & General': 'RG',
    'Information Technology': 'IT',
    'Reference': 'R',
    'Circulation': 'C'
  };
  const prefix = prefixMap[collectionType] || 'C';
  
  const classification = `${prefix}.${ddcCode}`;
  const authorCutter = getAuthorCutter(author);
  const titleMark = getTitleMark(title);
  const publishYear = year || new Date().getFullYear();
  
  return `${classification} ${authorCutter}${titleMark} ${publishYear}`;
};

const AddBook = ({ onBookAdded }) => {
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("Book Added Successfully!");
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [newDDCCode, setNewDDCCode] = useState("");
  const [categories, setCategories] = useState(bookSubjects);
  const [nextAccessionNumber, setNextAccessionNumber] = useState("Calculating...");
  const [nextCallNumber, setNextCallNumber] = useState("Choose a subject, author, title, and year");
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [duplicateBook, setDuplicateBook] = useState(null);

  const [book, setBook] = useState({
    title: "",
    year: "",
    genre: "",
    category: "",
    subject: "",
    stock: "1",
    collectionType: "Reference & General",
    sourceOfFunds: "",
    location: {
      shelf: "",
      level: ""
    },
    author: "",
    publisher: "",
    accessionNumber: "",
    image: null
  });

  const [preview, setPreview] = useState(null);
  const [base64Image, setBase64Image] = useState("");

  useEffect(() => {
    const fetchCustomSubjects = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/ddc`);
        const data = await response.json();
        if (response.ok && Array.isArray(data.subjects)) {
          const customLabels = data.subjects.map((subject) => subject.label);
          setCategories((current) => {
            const combined = new Map();
            [...bookSubjects, ...current, ...customLabels].forEach((subject) => {
              combined.set(subject, subject);
            });
            return Array.from(combined.keys()).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
          });
        }
      } catch (err) {
        console.error("Failed to load saved DDC subjects:", err);
      }
    };

    fetchCustomSubjects();
  }, []);

  // Fetch the next accession number when component mounts
  useEffect(() => {
    const fetchNextAccessionNumber = async () => {
      try {
        console.log("📚 Fetching next accession number...");
        
        // Get all books to find the highest accession number
        const response = await fetch(`${API_BASE_URL}/api/books/?limit=9999`);
        const data = await response.json();
        
        const currentYear = new Date().getFullYear();
        let highestNumber = 0;
        let highestBook = null;
        
        if (data.books && data.books.length > 0) {
          // Loop through ALL books to find the actual highest numeric accession number
          for (const book of data.books) {
            const accession = book.accessionNumber || "";
            if (accession.startsWith(`${currentYear}-`)) {
              const parts = accession.split('-');
              if (parts.length === 2) {
                const sequenceNum = parseInt(parts[1]);
                if (sequenceNum > highestNumber) {
                  highestNumber = sequenceNum;
                  highestBook = accession;
                }
              }
            }
          }
          
          console.log("📚 Highest accession number found:", highestBook || "None");
          
          const nextSequence = highestNumber + 1;
          const nextAccession = `${currentYear}-${String(nextSequence).padStart(4, '0')}`;
          console.log("📚 Next accession number will be:", nextAccession);
          setNextAccessionNumber(nextAccession);
        } else {
          // No books exist yet
          setNextAccessionNumber(`${currentYear}-0001`);
        }
      } catch (err) {
        console.error("❌ Error fetching accession number:", err);
        setNextAccessionNumber("Auto-generated");
      }
    };

    fetchNextAccessionNumber();
  }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;

    if (name === "year" && value !== "" && !/^\d+$/.test(value)) {
      return;
    }

    if (name === "image") {
      const file = files[0];
      
      // Validate file type
      if (file && !file.type.startsWith('image/')) {
        alert("Please select a valid image file");
        return;
      }

      // Validate file size (max 5MB)
      if (file && file.size > 5 * 1024 * 1024) {
        alert("Image size must be less than 5MB");
        return;
      }

      setBook({ ...book, image: file });
      setPreview(URL.createObjectURL(file));

      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          console.log("✅ Image converted to base64, size:", reader.result.length);
          setBase64Image(reader.result);
        }
      };
      reader.onerror = () => {
        console.error("❌ Error reading image file");
        alert("Error reading image file. Please try again.");
      };
      if (file) reader.readAsDataURL(file);

      return;
    }

    const updatedBook = { ...book, [name]: value };
    setBook(updatedBook);
    
    if (["subject", "category", "title", "author", "collectionType", "year"].includes(name)) {
      setNextCallNumber(generateLibraryCallNumber(
        updatedBook.collectionType || 'Reference & General',
        updatedBook.subject || updatedBook.category,
        updatedBook.author,
        updatedBook.title,
        updatedBook.year ? parseInt(updatedBook.year) : new Date().getFullYear()
      ));
    }
  };

  const handleAddCategory = async () => {
    const code = newDDCCode.trim();
    const name = newCategory.trim();

    if (!/^\d{3}(?:\.\d+)?$/.test(code)) {
      alert("Please enter a valid DDC code, for example 959.9");
      return;
    }
    if (!name) {
      alert("Please enter the subject name");
      return;
    }

    const subject = `${code} ${name}`;
    if (categories.includes(subject)) {
      setBook((current) => ({ ...current, category: subject, subject }));
      setShowCategoryModal(false);
      setNewDDCCode("");
      setNewCategory("");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/ddc`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, name })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to save DDC subject");
      }

      setCategories((current) => [...current, data.label].sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true })
      ));
      setBook((current) => ({ ...current, category: data.label, subject: data.label }));
      setNextCallNumber(generateLibraryCallNumber(
        book.collectionType,
        data.label,
        book.author,
        book.title,
        book.year ? parseInt(book.year) : new Date().getFullYear()
      ));
      setNewDDCCode("");
      setNewCategory("");
      setShowCategoryModal(false);
    } catch (err) {
      console.error("Failed to save custom DDC subject:", err);
      alert(err.message || "Failed to save DDC subject");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    console.log("📝 Form submitted with data:", {
      title: book.title,
      author: book.author,
      year: book.year,
      category: book.category,
      stock: book.stock,
      shelf: book.location.shelf,
      level: book.location.level
    });
    
    // Validate required fields
    if (!book.title || !book.title.trim()) {
      alert("Book title is required");
      return;
    }
    
    if (!book.author || !book.author.trim()) {
      alert("Author is required");
      return;
    }

    if (!book.year || !Number.isInteger(Number(book.year)) || book.year < 1000 || book.year > new Date().getFullYear() + 10) {
      alert("Please enter a valid year (between 1000 and " + (new Date().getFullYear() + 10) + ")");
      return;
    }
    
    if (!book.subject) {
      alert("Please select a subject");
      return;
    }
    
    if (!book.collectionType) {
      alert("Please select a collection type");
      return;
    }
    
    if (!book.stock || isNaN(book.stock) || book.stock < 1) {
      alert("Please enter a valid stock number (minimum 1)");
      return;
    }
    
    if (book.location.shelf === '' || isNaN(book.location.shelf)) {
      alert("Please enter a shelf number");
      return;
    }
    
    if (book.location.level === '' || isNaN(book.location.level)) {
      alert("Please enter a shelf level");
      return;
    }

    // Check for duplicates before submitting
    await checkDuplicate();
  };

  const checkDuplicate = async () => {
    try {
      console.log("🔍 Checking for duplicate books...");
      const res = await fetch(`${API_BASE_URL}/api/books/check-duplicate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: book.title,
          author: book.author
        })
      });

      const data = await res.json();
      
      if (data.isDuplicate) {
        console.log("⚠️  Duplicate book found:", data.message);
        setDuplicateBook(data.existingBook);
        setShowDuplicateModal(true);
      } else {
        console.log("✅ No duplicate found, proceeding with submission...");
        submitBook();
      }
    } catch (err) {
      console.error("❌ Error checking duplicate:", err);
      alert("Error checking for duplicates: " + (err.message || "Network error"));
    }
  };

  const addCopiesToExistingBook = async () => {
    const copiesToAdd = Number(book.stock);
    const currentStock = Number(duplicateBook?.stock);

    if (!duplicateBook?.id) {
      alert("The existing book could not be identified. Please cancel and try again.");
      return;
    }

    if (!Number.isInteger(copiesToAdd) || copiesToAdd < 1 || !Number.isInteger(currentStock) || currentStock < 0) {
      alert("Could not determine the current stock or number of copies to add. Please cancel and try again.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/books/${duplicateBook.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: currentStock + copiesToAdd })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || data.message || "Failed to update the existing book's stock");
      }

      setShowDuplicateModal(false);
      setDuplicateBook(null);
      setSuccessMessage(`${copiesToAdd} ${copiesToAdd === 1 ? "copy" : "copies"} added to the existing book.`);
      setShowSuccessModal(true);
      setBook({
        title: "",
        year: "",
        genre: "",
        category: book.category,
        stock: "1",
        location: { shelf: "", level: "" },
        author: "",
        publisher: "",
        accessionNumber: "",
        image: null
      });
      setPreview(null);
      setBase64Image("");

      if (onBookAdded) onBookAdded();
    } catch (err) {
      console.error("❌ Error adding copies to existing book:", err);
      alert("Failed to add copies: " + (err.message || "Network error"));
    } finally {
      setLoading(false);
    }
  };

  const submitBook = async () => {
    setLoading(true);
    console.log("🔄 Starting book submission...");

    const payload = {
      title: book.title,
      year: parseInt(book.year),
      author: book.author,
      publisher: book.publisher || "Unknown",
      category: book.category,
      subject: book.subject,
      collectionType: book.collectionType,
      sourceOfFunds: book.sourceOfFunds || null,
      stock: parseInt(book.stock) || 1,
      location: {
        genreCode: book.subject.slice(0, 3).toUpperCase(),
        shelf: parseInt(book.location.shelf),
        level: parseInt(book.location.level)
      },
      image: base64Image,
      userEmail: localStorage.getItem('userEmail') || 'admin'
    };

    console.log("📤 Submitting book with image:", {
      title: payload.title,
      hasImage: !!payload.image,
      imageSize: payload.image ? payload.image.length : 0
    });

    try {
      const res = await fetch(`${API_BASE_URL}/api/books`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      setLoading(false);

      if (res.ok) {
        console.log("✅ Book added successfully! Image URL:", data.book?.image);
        setSuccessMessage("Book Added Successfully!");
        setShowSuccessModal(true);
        setShowDuplicateModal(false);
        setBook({
          title: "",
          year: "",
          genre: "",
          category: book.category,  // Keep the selected category
          stock: "1",
          location: { shelf: "", level: "" },
          author: "",
          publisher: "",
          accessionNumber: "",
          image: null
        });
        setPreview(null);
        setBase64Image("");

        if (onBookAdded) onBookAdded();
      } else if (res.status === 409) {
        // Duplicate book error
        console.error("⚠️  Duplicate book error:", data.message);
        setDuplicateBook(data.existingBook);
        setShowDuplicateModal(true);
      } else {
        console.error("❌ Failed to add book:", data.error);
        alert("Failed to add book: " + (data.error || "Unknown error"));
      }
    } catch (err) {
      setLoading(false);
      console.error("❌ Error adding book:", err);
      alert("Error adding book: " + (err.message || "Network error"));
    }
  };

  return (
    <div className="add-book-container" style={styles.container}>
      {console.log("📝 AddBook component rendering")}
      <img src={logo} alt="Library Logo" style={styles.logo} />

      <h2 style={styles.title}>Add a Book</h2>

      <form onSubmit={handleSubmit} style={styles.form} aria-label="Add Book Form">

        <div style={styles.inputGroup}>
          <label style={styles.label}>Call Number (Auto-Generated)</label>
          <input 
            type="text" 
            value={nextCallNumber} 
            disabled 
            style={{...styles.input, backgroundColor: '#f5f5f5', color: '#666', cursor: 'not-allowed'}}
            aria-label="Auto-generated call number"
          />
          <small style={{color: '#999', marginTop: '5px', display: 'block'}}>Generated from collection type, subject, author Cutter table, title mark, and year.</small>
        </div>

        <div style={styles.inputGroup}>
          <label style={styles.label}>Accession Number (Auto-Generated)</label>
          <input 
            type="text" 
            value={nextAccessionNumber} 
            disabled 
            style={{...styles.input, backgroundColor: '#f5f5f5', color: '#666', cursor: 'not-allowed'}}
            aria-label="Auto-generated accession number"
          />
          <small style={{color: '#999', marginTop: '5px', display: 'block'}}>This book will automatically get this accession number</small>
        </div>

        <Input label="Book Title" name="title" value={book.title} onChange={handleChange} required />

        <Input label="Author" name="author" value={book.author} onChange={handleChange} required />

        <Input label="Publisher (Optional)" name="publisher" value={book.publisher} onChange={handleChange} />

        <Input
          label="Year Published"
          type="number"
          name="year"
          min="1000"
          max={new Date().getFullYear() + 10}
          step="1"
          value={book.year}
          onChange={handleChange}
          required
        />

        <Input label="Number of Copies" type="number" name="stock" min="1" value={book.stock} onChange={(e) => {
          const value = e.target.value;
          if (value === '' || parseInt(value) > 0) {
            setBook({ ...book, stock: value });
          }
        }} required />

        <DDCSubjectSelect
          label="Subject"
          name="subject"
          value={book.subject}
          onChange={handleChange}
          options={categories}
          required
        />

        <button type="button" onClick={() => setShowCategoryModal(true)} style={styles.addCategoryBtn}>
          + Add New Subject
        </button>

        <Select 
          label="Collection Type" 
          name="collectionType" 
          value={book.collectionType} 
          onChange={handleChange} 
          options={['Filipiniana', "Children's", 'Reference & General', 'Information Technology']} 
          required 
        />

        <Select 
          label="Source of Funds" 
          name="sourceOfFunds" 
          value={book.sourceOfFunds} 
          onChange={handleChange} 
          options={['', 'Donation', 'Locally funded', 'National Library of the Philippines']}
        />

        <div style={styles.row}>
          <Input small label="Shelf Number" name="shelf" type="number" min="0" value={book.location.shelf} onChange={(e) => {
            const value = e.target.value;
            if (value === '' || parseInt(value) >= 0) {
              setBook({ ...book, location: { ...book.location, shelf: value } });
            }
          }} required />
          <Input small label="Shelf Level" name="level" type="number" min="0" value={book.location.level} onChange={(e) => {
            const value = e.target.value;
            if (value === '' || parseInt(value) >= 0) {
              setBook({ ...book, location: { ...book.location, level: value } });
            }
          }} required />
        </div>

        <div style={styles.inputGroup}>
          <label style={styles.label}>Book Image</label>
          <input type="file" name="image" accept="image/*" onChange={handleChange} aria-label="Upload Book Image" />
          {preview && <img src={preview} alt="Preview" style={styles.preview} />}
        </div>

        <button type="submit" style={styles.submitBtn} disabled={loading}>
          {loading ? "Adding Book..." : "Add Book"}
        </button>
      </form>

      {showCategoryModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h3>Add New DDC Subject</h3>
            <label style={{ ...styles.label, marginTop: "10px" }}>DDC Code</label>
            <input
              type="text"
              placeholder="Example: 959.9"
              value={newDDCCode}
              onChange={(e) => setNewDDCCode(e.target.value)}
              style={styles.input}
            />
            <label style={{ ...styles.label, marginTop: "12px" }}>Subject Name</label>
            <input
              type="text"
              placeholder="Example: History of Philippines"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              style={styles.input}
            />
            <div style={{ display: "flex", gap: "10px", marginTop: "15px" }}>
              <button onClick={handleAddCategory} style={styles.submitBtn}>
                Save DDC Subject
              </button>
              <button onClick={() => {
                setShowCategoryModal(false);
                setNewDDCCode("");
                setNewCategory("");
              }} style={styles.cancelBtn}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showSuccessModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h3>{successMessage}</h3>
            <button onClick={() => setShowSuccessModal(false)} style={styles.closeModalBtn}>
              Close
            </button>
          </div>
        </div>
      )}

      {showDuplicateModal && duplicateBook && (
        <div style={styles.modalOverlay}>
          <div style={{...styles.modal, maxWidth: '450px', background: '#fff3cd'}}>
            <h3 style={{color: '#856404', marginTop: 0}}>⚠️ Duplicate Book Warning</h3>
            <p style={{color: '#856404', fontSize: '14px', lineHeight: '1.6'}}>
              This book already exists in the library system:
            </p>
            <div style={{
              background: '#fff',
              padding: '15px',
              borderRadius: '5px',
              marginBottom: '15px',
              border: '1px solid #ffeaa7'
            }}>
              <p style={{margin: '8px 0', fontSize: '14px'}}>
                <strong>Title:</strong> {duplicateBook.title}
              </p>
              <p style={{margin: '8px 0', fontSize: '14px'}}>
                <strong>Author:</strong> {duplicateBook.author}
              </p>
              <p style={{margin: '8px 0', fontSize: '14px'}}>
                <strong>Year:</strong> {duplicateBook.year}
              </p>
              <p style={{margin: '8px 0', fontSize: '14px'}}>
                <strong>Accession #:</strong> {duplicateBook.accessionNumber}
              </p>
              <p style={{margin: '8px 0', fontSize: '14px'}}>
                <strong>Current Stock:</strong> {duplicateBook.stock}
              </p>
            </div>
            <p style={{color: '#856404', fontSize: '13px', fontStyle: 'italic'}}>
              Add {book.stock} {Number(book.stock) === 1 ? "copy" : "copies"} to this book's stock, or cancel?
            </p>
            <div style={{ display: "flex", gap: "10px", marginTop: "15px", justifyContent: 'center' }}>
              <button 
                onClick={addCopiesToExistingBook}
                style={{...styles.submitBtn, background: '#ff9800'}}
                disabled={loading}
              >
                {loading ? "Adding..." : "Add Copies"}
              </button>
              <button 
                onClick={() => { 
                  setShowDuplicateModal(false); 
                  setDuplicateBook(null);
                }} 
                style={styles.cancelBtn}
                disabled={loading}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Input = ({ label, name, value, onChange, type = "text", required = false, disabled = false, small = false, min = undefined, max = undefined, step = undefined }) => (
  <div style={{ marginBottom: "15px", width: small ? "48%" : "100%" }}>
    <label style={styles.label}>{label}</label>
    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      required={required}
      disabled={disabled}
      aria-label={label}
      style={styles.input}
      min={min}
      max={max}
      step={step}
    />
  </div>
);

const Select = ({ label, name, value, onChange, options, required = false }) => (
  <div style={styles.inputGroup}>
    <label style={styles.label}>{label}</label>
    <select name={name} value={value} onChange={onChange} required={required} style={styles.input} aria-label={label}>
      <option value="">Select {label}</option>
      {options.map((opt) => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
  </div>
);

const DDCSubjectSelect = ({ label, name, value, onChange, options, required = false }) => (
  <DDCSubjectSearch
    label={label}
    name={name}
    value={value}
    onChange={onChange}
    options={options}
    required={required}
  />
);

const DDCSubjectSearch = ({ label, name, value, onChange, options, required = false }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const searchText = value.trim().toLowerCase();
  const matches = options
    .filter((option) => option.toLowerCase().includes(searchText))
    .slice(0, 20);

  const selectOption = (option) => {
    onChange({ target: { name, value: option } });
    setIsOpen(false);
  };

  return (
    <div style={{ ...styles.inputGroup, position: "relative" }}>
      <label style={styles.label}>{label}</label>
      <input
        type="text"
        name={name}
        value={value}
        onChange={(event) => {
          onChange(event);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => window.setTimeout(() => setIsOpen(false), 120)}
        required={required}
        placeholder="Search DDC code or subject"
        autoComplete="off"
        aria-label={label}
        style={styles.input}
      />
      {isOpen && (
        <div style={styles.ddcDropdown}>
          {matches.length > 0 ? matches.map((option) => (
            <button
              key={option}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectOption(option)}
              style={styles.ddcOption}
            >
              {option}
            </button>
          )) : (
            <div style={styles.ddcEmpty}>No matching DDC subject</div>
          )}
        </div>
      )}
    </div>
  );
};

const styles = {
  container: { display: "flex", flexDirection: "column", alignItems: "center", padding: "30px", minHeight: "100%", width: "100%", visibility: "visible", opacity: 1 },
  logo: { width: "100px", marginBottom: "15px" },
  title: { fontWeight: "700", marginBottom: "20px" },
  form: { width: "100%", maxWidth: "450px" },
  row: { display: "flex", justifyContent: "space-between", gap: "10px" },
  inputGroup: { marginBottom: "15px", width: "104%" },
  label: { display: "block", marginBottom: "6px", fontWeight: "600" },
  input: { width: "100%", padding: "8px", borderRadius: "5px", border: "1px solid #ccc", visibility: "visible" },
  ddcDropdown: { position: "absolute", top: "64px", left: 0, right: "-4%", zIndex: 20, maxHeight: "220px", overflowY: "auto", background: "#fff", border: "1px solid #ccc", borderRadius: "5px", boxShadow: "0 4px 12px rgba(0,0,0,0.12)" },
  ddcOption: { width: "100%", padding: "9px 10px", border: "none", borderBottom: "1px solid #eee", background: "#fff", textAlign: "left", cursor: "pointer", fontSize: "14px" },
  ddcEmpty: { padding: "10px", color: "#777", fontSize: "14px" },
  preview: { width: "100%", marginTop: "10px", borderRadius: "5px" },
  submitBtn: { width: "100%", padding: "12px", backgroundColor: "#1dbf73", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", pointerEvents: "auto", visibility: "visible" },
  addCategoryBtn: { width: "104%", padding: "10px", backgroundColor: "#17a2b8", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", marginTop: "-10px", marginBottom: "15px", pointerEvents: "auto", visibility: "visible" },
  cancelBtn: { flex: 1, padding: "12px", backgroundColor: "#6c757d", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", pointerEvents: "auto", visibility: "visible" },
  modalOverlay: { position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000, visibility: "visible" },
  modal: { background: "#fff", padding: "30px", borderRadius: "8px", textAlign: "center", width: "300px", zIndex: 2001, maxHeight: "90vh", overflowY: "auto", visibility: "visible" },
  closeModalBtn: { marginTop: "15px", padding: "8px 15px", background: "#1dbf73", color: "#fff", border: "none", borderRadius: "5px", cursor: "pointer", pointerEvents: "auto", visibility: "visible" }
};

export default AddBook;
