const Transaction = require('../models/Transaction');
const Book = require('../models/Book');
const ReturnRequest = require('../models/ReturnRequest');
const Log = require('../models/Log');

const createReturnRequest = async ({ transactionId, condition = 'good', notes = null }) => {
  const transaction = await Transaction.findById(transactionId);
  if (!transaction) {
    const error = new Error('Transaction not found');
    error.statusCode = 404;
    throw error;
  }
  if (transaction.type !== 'borrow' || !['active', 'borrowed'].includes(transaction.status)) {
    const error = new Error('This transaction is not an active borrow');
    error.statusCode = 400;
    throw error;
  }

  const book = await Book.findById(transaction.bookId);
  if (!book) {
    const error = new Error('Book not found');
    error.statusCode = 404;
    throw error;
  }

  const existingRequest = await ReturnRequest.findOne({
    transactionId: transaction._id,
    status: 'pending'
  });
  if (existingRequest) {
    const error = new Error('Return request already submitted for this book');
    error.statusCode = 409;
    throw error;
  }

  const returnRequest = new ReturnRequest({
    transactionId: transaction._id,
    bookId: transaction.bookId,
    bookTitle: book.title,
    userEmail: transaction.userEmail,
    status: 'pending',
    condition,
    notes
  });

  await Promise.all([
    returnRequest.save(),
    new Log({
      userEmail: transaction.userEmail,
      action: 'return',
      actionType: 'transaction',
      transactionId: transaction._id,
      bookId: book._id,
      bookTitle: book.title,
      description: `Submitted return request for book: ${book.title}`,
      status: 'pending'
    }).save()
  ]);

  return returnRequest;
};

module.exports = { createReturnRequest };
