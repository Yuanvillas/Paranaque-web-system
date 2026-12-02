import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import "../styles/user-home.css";

const MyShelf = () => {
  const [transactions, setTransactions] = useState([]);
  const [error, setError] = useState(null);
  const [borrowingReservationId, setBorrowingReservationId] = useState(null);
  const userEmail = localStorage.getItem("userEmail");
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchTransactions = useCallback(async () => {
    try {
      console.log('Fetching transactions for user:', userEmail);
      const res = await fetch(`https://paranaque-web-system.onrender.com/api/transactions/user/${userEmail}`);
      const data = await res.json();
      if (res.ok) {
        console.log('User transactions response:', data);

        const allTransactions = data.transactions || [];
        setTransactions(allTransactions);
      } else {
        console.error('Failed to load transactions:', data.message);
        setError(data.message || "Failed to load your books");
      }
    } catch (err) {
      console.error('Error fetching transactions:', err);
      setError("Error loading your books");
    }
  }, [userEmail]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const handleReturn = async (transactionId) => {
    try {
      // Show a dialog to confirm book condition
      const { value: condition } = await Swal.fire({
        title: "Book Condition",
        input: "select",
        inputOptions: {
          good: "Good Condition",
          damaged: "Damaged",
          lost: "Lost"
        },
        inputValue: "good",
        showCancelButton: true,
        confirmButtonText: "Submit Return Request",
        inputValidator: (value) => {
          if (!value) {
            return "Please select a condition";
          }
        }
      });

      if (!condition) return;

      const { value: notes } = await Swal.fire({
        title: "Additional Notes (Optional)",
        input: "textarea",
        inputPlaceholder: "Add any notes about the book condition or return...",
        showCancelButton: true,
        confirmButtonText: "Submit Return Request"
      });

      // Submit return request
      const res = await fetch(`https://paranaque-web-system.onrender.com/api/transactions/request-return/${transactionId}`, {
        method: "POST",
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          condition,
          notes: notes || null
        })
      });

      if (res.ok) {
        await Swal.fire({
          title: "Parañaledge",
          text: "Return request submitted successfully! The librarian will review and approve it.",
          icon: "success",
          confirmButtonText: "OK"
        });
        fetchTransactions();
      } else {
        // Handle non-JSON responses
        let errorMessage = "Failed to submit return request";
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          errorMessage = data.message || errorMessage;
        }
        await Swal.fire({
          title: "Parañaledge",
          text: errorMessage,
          icon: "error",
          confirmButtonText: "OK"
        });
      }
    } catch (err) {
      console.error(err);
      await Swal.fire({
        title: "Parañaledge",
        text: "Error submitting return request",
        icon: "error",
        confirmButtonText: "OK"
      });
    }
  };

  const handleCancel = async (transactionId, type) => {
    try {
      // Use the appropriate endpoint based on transaction type
      const endpoint = type === 'reserve' 
        ? `https://paranaque-web-system.onrender.com/api/transactions/cancel-reservation/${transactionId}`
        : `https://paranaque-web-system.onrender.com/api/transactions/cancel-pending/${transactionId}`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ userEmail })
      });

      if (res.ok) {
        await Swal.fire({
          title: "Parañaledge",
          text: "Request cancelled successfully!",
          icon: "success",
          confirmButtonText: "OK"
        });
        fetchTransactions();
      } else {
        // Handle non-JSON responses
        let errorMessage = "Failed to cancel request";
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          errorMessage = data.message || errorMessage;
        }
        await Swal.fire({
          title: "Parañaledge",
          text: errorMessage,
          icon: "error",
          confirmButtonText: "OK"
        });
      }
    } catch (err) {
      console.error(err);
      await Swal.fire({
        title: "Parañaledge",
        text: "Error cancelling request",
        icon: "error",
        confirmButtonText: "OK"
      });
    }
  };

  const handleBorrowRequest = async (reservation) => {
    const confirmation = await Swal.fire({
      title: "Request to Borrow?",
      text: "Your request will be sent for librarian approval.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Submit Request",
      cancelButtonText: "Cancel"
    });

    if (!confirmation.isConfirmed) return;

    setBorrowingReservationId(reservation._id);
    try {
      const response = await fetch("https://paranaque-web-system.onrender.com/api/transactions/borrow-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId: reservation.bookId,
          userEmail,
          reservationId: reservation._id
        })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to submit borrow request");
      }

      await Swal.fire({
        title: "Parañaledge",
        text: data.message || "Borrow request submitted and pending librarian approval.",
        icon: "success",
        confirmButtonText: "OK"
      });
      await fetchTransactions();
    } catch (err) {
      console.error("Error submitting borrow request:", err);
      await Swal.fire({
        title: "Parañaledge",
        text: err.message || "Error submitting borrow request.",
        icon: "error",
        confirmButtonText: "OK"
      });
    } finally {
      setBorrowingReservationId(null);
    }
  };

  const hasBorrowRequest = (item) => transactions.some(transaction =>
    String(transaction.bookId) === String(item.bookId) &&
    transaction.type === "borrow" &&
    ["pending", "active", "approved"].includes(transaction.status)
  );

  const borrowedBooks = transactions.filter(t => t.type === 'borrow' && t.status === 'active');
  const reservedBooks = transactions.filter(t =>
    t.type === 'reserve' && t.status === 'active'
  );
  const completedBooks = transactions.filter(t => t.type === 'borrow' && t.status === 'completed');
  const pendingBooks = transactions.filter(t => 
    (t.type === 'borrow' || t.type === 'reserve') && t.status === 'pending'
  );

  // Get filtered items based on active tab
  const getFilteredItems = () => {
    switch(activeTab) {
      case 'borrowed':
        return borrowedBooks;
      case 'reserved':
        return reservedBooks;
      case 'completed':
        return completedBooks;
      case 'pending':
        return pendingBooks;
      default:
        return [
          ...borrowedBooks,
          ...reservedBooks,
          ...completedBooks,
          ...pendingBooks
        ];
    }
  };

  const filteredItems = getFilteredItems();

  // Search filter
  const searchFilteredItems = filteredItems.filter(item => {
    const searchLower = searchQuery.toLowerCase();
    return item.bookTitle.toLowerCase().includes(searchLower);
  });

  // Count all items for display
  const allCount = borrowedBooks.length + reservedBooks.length + completedBooks.length + pendingBooks.length;


  return (
    <div style={{ padding: "20px" }}>
      <h2 style={{ fontWeight: '600', fontSize: '25px', marginBottom: '20px' }}>My Shelf</h2>

      {/* Borrowing Limit Progress Bar */}
      <div style={{
        backgroundColor: '#f5f5f5',
        border: '1px solid #e0e0e0',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '20px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <strong style={{ fontSize: '14px', color: '#333' }}>📚 Books Borrowed</strong>
          <span style={{ fontSize: '14px', fontWeight: '600', color: borrowedBooks.length >= 3 ? '#d32f2f' : '#2e7d32' }}>
            {borrowedBooks.length}/3
          </span>
        </div>
        <div style={{
          width: '100%',
          height: '24px',
          backgroundColor: '#e0e0e0',
          borderRadius: '12px',
          overflow: 'hidden',
          border: '1px solid #bdbdbd'
        }}>
          <div style={{
            height: '100%',
            width: `${(borrowedBooks.length / 3) * 100}%`,
            backgroundColor: borrowedBooks.length >= 3 ? '#d32f2f' : borrowedBooks.length >= 2 ? '#ff9800' : '#4caf50',
            transition: 'all 0.3s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '12px',
            fontWeight: '600'
          }}>
            {borrowedBooks.length > 0 && `${borrowedBooks.length}`}
          </div>
        </div>
        <p style={{ fontSize: '12px', color: '#666', margin: '8px 0 0', textAlign: 'center' }}>
          {borrowedBooks.length === 0 && "No books borrowed yet"}
          {borrowedBooks.length === 1 && "You can borrow 2 more books"}
          {borrowedBooks.length === 2 && "You can borrow 1 more book"}
          {borrowedBooks.length >= 3 && "Limit reached - return a book to borrow another"}
        </p>
      </div>

      {error && <div className="error-msg">{error}</div>}

      {/* Filter Tabs */}
      <div className="shelf-tabs">
        <button 
          className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          All ({allCount})
        </button>
        <button 
          className={`tab-btn ${activeTab === 'borrowed' ? 'active' : ''}`}
          onClick={() => setActiveTab('borrowed')}
        >
          Borrowed ({borrowedBooks.length})
        </button>
        <button 
          className={`tab-btn ${activeTab === 'reserved' ? 'active' : ''}`}
          onClick={() => setActiveTab('reserved')}
        >
          Reserved ({reservedBooks.length})
        </button>
        <button 
          className={`tab-btn ${activeTab === 'completed' ? 'active' : ''}`}
          onClick={() => setActiveTab('completed')}
        >
          Completed ({completedBooks.length})
        </button>
        <button 
          className={`tab-btn ${activeTab === 'pending' ? 'active' : ''}`}
          onClick={() => setActiveTab('pending')}
        >
          Pending ({pendingBooks.length})
        </button>
      </div>

      {/* Search Bar */}
      <div style={{ marginBottom: '20px', marginTop: '20px' }}>
        <input
          type="text"
          placeholder="🔍 Search by book title..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            padding: '12px 16px',
            borderRadius: '6px',
            border: '2px solid #ddd',
            fontSize: '14px',
            boxSizing: 'border-box',
            transition: 'all 0.3s',
            fontFamily: 'Arial, sans-serif'
          }}
          onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
          onBlur={(e) => e.target.style.borderColor = '#ddd'}
        />
        {searchQuery && (
          <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#666' }}>
            Found {searchFilteredItems.length} book{searchFilteredItems.length !== 1 ? 's' : ''}
          </p>
        )}
      </div>

      {/* Cards Container for non-all/non-completed tabs */}
      {activeTab !== 'all' && activeTab !== 'completed' ? (
        <div className="shelf-cards-container">
          {searchFilteredItems.length > 0 ? (
            searchFilteredItems.map((item) => (
              <div key={item._id} className="shelf-card">
                <h3>{item.bookTitle}</h3>
                {item.copyNumber && <p className="info-label">COPY NUMBER: {item.copyNumber}</p>}
                
                <div className="shelf-card-badge">
                  {item.status === 'pending' ? (
                    <span className="badge pending">⏱ Pending</span>
                  ) : item.type === 'borrow' ? (
                    <span className="badge borrowed">📖 Borrowed</span>
                  ) : (
                    <span className="badge reserved">♦ Reserved</span>
                  )}
                </div>

                <div className="shelf-card-info">
                  <p className="info-label">REQUEST DATE:</p>
                  <p className="info-value">
                    {new Date(item.startDate).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}, {new Date(item.startDate).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>

                {item.endDate && item.status !== 'pending' && (
                  <div className="shelf-card-info">
                    <p className="info-label">DUE DATE:</p>
                    <p className="info-value">
                      {new Date(item.endDate).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                )}

                {item.type === 'borrow' && item.status === 'active' && (
                  <div className="shelf-card-actions">
                    <button 
                      className="shelf-card-btn return-btn"
                      onClick={() => handleReturn(item._id)}
                    >
                      Return
                    </button>
                  </div>
                )}

                {(item.status === 'pending' || item.type === 'reserve') && (
                  <div className="shelf-card-actions">
                    {item.type === 'reserve' && item.status === 'active' && (
                      <button
                        className="shelf-card-btn borrow-btn"
                        onClick={() => handleBorrowRequest(item)}
                        disabled={borrowingReservationId === item._id || hasBorrowRequest(item)}
                      >
                        {borrowingReservationId === item._id
                          ? 'Submitting...'
                          : hasBorrowRequest(item)
                            ? 'Borrow Requested'
                            : 'Borrow'}
                      </button>
                    )}
                    <button 
                      className="shelf-card-btn cancel-btn"
                      onClick={() => handleCancel(item._id, item.type)}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="empty-shelf">
              <p>No books in this category</p>
            </div>
          )}
        </div>
      ) : (
        /* Table view for All tab */
        <div className="shelf-table-container" style={{ overflowX: 'auto', marginTop: '20px' }}>
          {searchFilteredItems.length > 0 ? (
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              backgroundColor: '#fff',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              borderRadius: '8px',
              overflow: 'hidden'
            }}>
              <thead>
                <tr style={{ backgroundColor: '#2e7d32', color: 'white' }}>
                  <th style={{ padding: '15px', textAlign: 'left', fontWeight: 'bold' }}>Book Title</th>
                  <th style={{ padding: '15px', textAlign: 'left', fontWeight: 'bold' }}>Type</th>
                  <th style={{ padding: '15px', textAlign: 'left', fontWeight: 'bold' }}>Status</th>
                  <th style={{ padding: '15px', textAlign: 'left', fontWeight: 'bold' }}>Request Date</th>
                  <th style={{ padding: '15px', textAlign: 'left', fontWeight: 'bold' }}>Due Date</th>
                  <th style={{ padding: '15px', textAlign: 'center', fontWeight: 'bold' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {searchFilteredItems.map((item, index) => (
                  <tr key={item._id} style={{
                    backgroundColor: index % 2 === 0 ? '#f9f9f9' : '#fff',
                    borderBottom: '1px solid #e0e0e0'
                  }}>
                    <td style={{ padding: '12px 15px' }}>
                      {item.bookTitle}
                      {item.copyNumber && (
                        <div style={{ fontSize: '12px', color: '#666' }}>Copy: {item.copyNumber}</div>
                      )}
                    </td>
                    <td style={{ padding: '12px 15px', textTransform: 'capitalize' }}>
                      <button
                        type="button"
                        onClick={() => setActiveTab(
                          item.status === 'pending'
                            ? 'pending'
                            : item.status === 'completed'
                              ? 'completed'
                              : item.type === 'reserve'
                                ? 'reserved'
                                : 'borrowed'
                        )}
                        aria-label={`Show ${item.type === 'reserve' ? 'reserved' : item.status === 'completed' ? 'completed' : item.status === 'pending' ? 'pending' : 'borrowed'} books`}
                        style={{
                          padding: 0,
                          border: 0,
                          background: 'none',
                          color: '#1565c0',
                          textDecoration: 'underline',
                          cursor: 'pointer',
                          font: 'inherit'
                        }}
                      >
                        {item.type === 'borrow' ? '📖 Borrow' : '♦ Reserve'}
                      </button>
                    </td>
                    <td style={{ padding: '12px 15px' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: 'bold',
                        backgroundColor: 
                          item.status === 'active' ? '#c8e6c9' :
                          item.status === 'pending' ? '#fff9c4' :
                          item.status === 'completed' ? '#b2dfdb' : '#f8bbd0',
                        color:
                          item.status === 'active' ? '#1b5e20' :
                          item.status === 'pending' ? '#f57f17' :
                          item.status === 'completed' ? '#00695c' : '#c2185b'
                      }}>
                        {item.status.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '12px 15px' }}>
                      {new Date(item.startDate).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}, {new Date(item.startDate).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                    <td style={{ padding: '12px 15px' }}>
                      {item.endDate && item.status !== 'pending' ? (
                        new Date(item.endDate).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })
                      ) : (
                        '-'
                      )}
                    </td>
                    <td style={{ padding: '12px 15px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        {item.type === 'borrow' && item.status === 'active' && (
                          <button 
                            onClick={() => handleReturn(item._id)}
                            style={{
                              padding: '6px 12px',
                              backgroundColor: '#4CAF50',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px',
                              fontWeight: 'bold'
                            }}
                          >
                            Return
                          </button>
                        )}
                        {(item.status === 'pending' || item.type === 'reserve') && (
                          <button 
                            onClick={() => handleCancel(item._id, item.type)}
                            style={{
                              padding: '6px 12px',
                              backgroundColor: '#f44336',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px',
                              fontWeight: 'bold'
                            }}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-shelf" style={{ textAlign: 'center', padding: '40px' }}>
              <p>No books in this category</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MyShelf;
