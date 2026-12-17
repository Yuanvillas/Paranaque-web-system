import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';
import { clearAuthData } from '../utils/authHelper';
import './OverdueModal.css';

/**
 * OverdueModal Component
 * 
 * Displays overdue books and blocks access until all return requests are approved.
 * 
 * Features:
 * - Shows all overdue books with details
 * - Blocks access to the rest of the application
 * - Allows users to request return of overdue books
 * - Communicates with admin/librarian for approval
 */

const OverdueModal = ({ overdueBooks, userEmail, onAccessRestored }) => {
  const navigate = useNavigate();
  const [submittingBook, setSubmittingBook] = useState(null);
  const [requestedBooks, setRequestedBooks] = useState(new Set());
  const [bookConditions, setBookConditions] = useState({});
  const [currentOverdueBooks, setCurrentOverdueBooks] = useState(overdueBooks);

  useEffect(() => {
    setCurrentOverdueBooks(overdueBooks);
  }, [overdueBooks]);

  useEffect(() => {
    if (!userEmail) return undefined;

    let isCurrent = true;
    const refreshOverdueBooks = async () => {
      try {
        const response = await axios.get(
          `https://paranaque-web-system.onrender.com/api/transactions/overdue/user/${encodeURIComponent(userEmail)}`
        );
        if (!isCurrent) return;

        const latestOverdueBooks = Array.isArray(response.data.overdue) ? response.data.overdue : [];
        setCurrentOverdueBooks(latestOverdueBooks);
        if (latestOverdueBooks.length === 0) onAccessRestored?.();
      } catch (error) {
        console.error('Error refreshing overdue books:', error);
      }
    };

    const interval = setInterval(refreshOverdueBooks, 15000);
    return () => {
      isCurrent = false;
      clearInterval(interval);
    };
  }, [onAccessRestored, userEmail]);

  useEffect(() => {
    if (!userEmail) return;

    let isCurrent = true;
    const fetchPendingRequests = async () => {
      try {
        const response = await axios.get(
          `https://paranaque-web-system.onrender.com/api/transactions/return-requests/user/${encodeURIComponent(userEmail)}`
        );
        const requests = response.data.requests || [];
        if (isCurrent) {
          setRequestedBooks(new Set(
            requests
              .filter((request) => request.status === 'pending')
              .map((request) => String(request.transactionId))
          ));
        }
      } catch (error) {
        console.error('Error fetching pending return requests:', error);
      }
    };

    fetchPendingRequests();
    const interval = setInterval(fetchPendingRequests, 15000);
    return () => {
      isCurrent = false;
      clearInterval(interval);
    };
  }, [userEmail]);

  const handleLogout = async () => {
    const confirmed = await Swal.fire({
      title: 'Logout Confirmation',
      text: 'Are you sure you want to logout? Another user can then login with their account.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d32f2f',
      cancelButtonColor: '#666',
      confirmButtonText: 'Yes, Logout',
      cancelButtonText: 'Cancel',
      didOpen: () => {
        // Ensure the dialog appears on top
        const swalContainer = document.querySelector('.swal2-container');
        if (swalContainer) {
          swalContainer.style.zIndex = '99999';
        }
      }
    });

    if (confirmed.isConfirmed) {
      // Clear all session data
      clearAuthData();
      sessionStorage.clear();

      // Redirect to login immediately
      setTimeout(() => {
        navigate('/', { replace: true });
      }, 100);
    }
  };

  const handleRequestReturn = async (overdueTransaction) => {
    if (!overdueTransaction._id) {
      Swal.fire({
        title: 'Parañaledge',
        text: 'Transaction ID not found',
        icon: 'error',
        confirmButtonText: 'OK'
      });
      return;
    }

    setSubmittingBook(overdueTransaction._id);

    try {
      // Show loading
      Swal.fire({
        title: 'Submitting...',
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });

      const condition = bookConditions[overdueTransaction._id] || 'good';

      await axios.post(
        `https://paranaque-web-system.onrender.com/api/transactions/request-return/${overdueTransaction._id}`,
        {
          condition,
          notes: `Book is overdue. Return requested by user on ${new Date().toLocaleDateString()}`
        }
      );

      Swal.hideLoading();

      // Show toast notification
      Swal.fire({
        title: '✓ Request Submitted!',
        text: 'The librarian will review your request soon.',
        icon: 'success',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true
      });

      // Mark book as requested
      const newRequested = new Set(requestedBooks);
      newRequested.add(overdueTransaction._id);
      setRequestedBooks(newRequested);

    } catch (error) {
      Swal.hideLoading();
      const errorMessage = error.response?.data?.message || 'Failed to submit return request';
      
      Swal.fire({
        title: 'Parañaledge',
        text: errorMessage,
        icon: 'error',
        confirmButtonText: 'OK'
      });
    } finally {
      setSubmittingBook(null);
    }
  };

  const handleConditionChange = (bookId, condition) => {
    setBookConditions({
      ...bookConditions,
      [bookId]: condition
    });
  };

  const calculateDaysOverdue = (endDate) => {
    const end = new Date(endDate);
    const now = new Date();
    const daysOverdue = Math.floor((now - end) / (1000 * 60 * 60 * 24));
    return daysOverdue > 0 ? daysOverdue : 0;
  };

  const allBooksRequested = currentOverdueBooks.length > 0 &&
    currentOverdueBooks.every(book => requestedBooks.has(book._id));

  return (
    <div className="overdue-modal-overlay">
      <div className="overdue-modal-container">
        <div className="overdue-modal-header">
          <h2>⚠️ Overdue Books Notice</h2>
          <p className="overdue-modal-subtitle">Your access is locked until your return requests are approved</p>
        </div>

        <div className="overdue-modal-content">
          <p className="overdue-modal-description">
            Submit a return request for each overdue book. You must stay on this page until a librarian or admin approves them.
          </p>

          <div className="overdue-books-list">
            {currentOverdueBooks.length > 0 ? (
              currentOverdueBooks.map((book) => {
                const isRequested = requestedBooks.has(book._id);
                const daysOverdue = calculateDaysOverdue(book.endDate);

                return (
                  <div key={book._id} className={`overdue-book-item ${isRequested ? 'requested' : ''}`}>
                    <div className="overdue-book-header">
                      <h3>{book.bookTitle}</h3>
                      <span className={`days-overdue-badge ${daysOverdue > 30 ? 'critical' : daysOverdue > 14 ? 'warning' : ''}`}>
                        {daysOverdue} days overdue
                      </span>
                    </div>

                    <div className="overdue-book-details">
                      <div className="detail-item">
                        <label>Due Date:</label>
                        <span>{new Date(book.endDate).toLocaleDateString('en-US', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}</span>
                      </div>
                      <div className="detail-item">
                        <label>Book ID:</label>
                        <span>{book.bookId}</span>
                      </div>
                    </div>

                    {!isRequested && (
                      <div className="overdue-book-condition">
                        <label htmlFor={`condition-${book._id}`}>Book Condition:</label>
                        <select
                          id={`condition-${book._id}`}
                          value={bookConditions[book._id] || 'good'}
                          onChange={(e) => handleConditionChange(book._id, e.target.value)}
                          className="condition-select"
                        >
                          <option value="good">Good</option>
                          <option value="damaged">Damaged</option>
                          <option value="lost">Lost</option>
                        </select>
                      </div>
                    )}

                    <button
                      className={`request-return-btn ${isRequested ? 'requested' : ''}`}
                      onClick={() => handleRequestReturn(book)}
                      disabled={submittingBook === book._id || isRequested}
                    >
                      {isRequested ? '⏳ Awaiting Approval' : submittingBook === book._id ? 'Submitting...' : 'Request Return'}
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="no-overdues">
                <p>No overdue books found</p>
              </div>
            )}
          </div>

          {allBooksRequested && currentOverdueBooks.length > 0 && (
            <div className="all-requests-submitted">
              <p>✓ All return requests have been submitted.</p>
              <p className="small-text">Your access will unlock automatically after a librarian/admin approves every request.</p>
            </div>
          )}
        </div>

        <div className="overdue-modal-footer">
          <p className="footer-note">If you need assistance, please contact the librarian.</p>
          <button 
            className="logout-btn"
            onClick={handleLogout}
            title="Switch to another user account"
          >
            🚪 Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default OverdueModal;
