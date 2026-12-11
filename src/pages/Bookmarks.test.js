import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import Bookmarks from "./Bookmarks";

jest.mock("sweetalert2", () => ({ fire: jest.fn() }));

const originalFetch = global.fetch;

beforeEach(() => {
  localStorage.setItem("userEmail", "reader@example.com");
  global.fetch = jest.fn();
});

afterEach(() => {
  global.fetch = originalFetch;
  localStorage.clear();
  jest.clearAllMocks();
});

test("shows a recoverable error when the bookmarks response has no list", async () => {
  global.fetch.mockResolvedValue({
    ok: true,
    json: async () => ({ message: "Unexpected response" })
  });

  render(<Bookmarks />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load your bookmarks.");
  expect(screen.getByRole("button", { name: "Try Again" })).toBeInTheDocument();
});

test("skips bookmarks whose book was deleted", async () => {
  global.fetch.mockResolvedValue({
    ok: true,
    json: async () => ({
      bookmarks: [
        { _id: "orphaned-bookmark", book_id: null },
        {
          _id: "valid-bookmark",
          book_id: {
            _id: "book-1",
            title: "A Saved Book",
            author: "A. Writer",
            category: "Fiction",
            year: 2020
          }
        }
      ]
    })
  });

  render(<Bookmarks />);

  expect(await screen.findByRole("heading", { name: "A Saved Book" })).toBeInTheDocument();
  expect(screen.queryByText("No Bookmarks Yet")).not.toBeInTheDocument();
});

test("opens full book details from a bookmark card", async () => {
  global.fetch.mockResolvedValue({
    ok: true,
    json: async () => ({
      bookmarks: [{
        _id: "bookmark-1",
        book_id: {
          _id: "book-1",
          title: "A Saved Book",
          author: "A. Writer",
          publisher: "Library Press",
          category: "Fiction",
          subject: "Adventure",
          year: 2020,
          accessionNumber: "2020-001",
          callNumber: "FIC WRI",
          collectionType: "Reference & General",
          sourceOfFunds: "Donation",
          stock: 3,
          availableStock: 2,
          description: "The complete description."
        }
      }]
    })
  });

  render(<Bookmarks />);

  fireEvent.click(await screen.findByRole("button", { name: "View details for A Saved Book" }));

  const detailsDialog = screen.getByRole("dialog", { name: "A Saved Book" });
  expect(within(detailsDialog).getByText("Library Press")).toBeInTheDocument();
  expect(within(detailsDialog).getByText("2020-001")).toBeInTheDocument();
  expect(within(detailsDialog).getByText("The complete description.")).toBeInTheDocument();
  expect(within(detailsDialog).getByText("2")).toBeInTheDocument();
});
