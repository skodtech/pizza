import {
  createContext,
  FC,
  PropsWithChildren,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react"

import { api } from "@/services/api"
import type { BookItem } from "@/services/api/types"
import { formatDate } from "@/utils/formatDate"

export type BookContextType = {
  totalBooks: number
  totalLiked: number
  booksForList: BookItem[]
  fetchBooks: () => Promise<void>
  likedOnly: boolean
  toggleLikedOnly: () => void
  hasLiked: (book: BookItem) => boolean
  toggleLike: (book: BookItem) => void
}

export const BookContext = createContext<BookContextType | null>(null)

export interface BookProviderProps {}

export const BookProvider: FC<PropsWithChildren<BookProviderProps>> = ({ children }) => {
  const [books, setBooks] = useState<BookItem[]>([])
  const [liked, setLiked] = useState<string[]>([])
  const [likedOnly, setLikedOnly] = useState<boolean>(false)

  const fetchBooks = useCallback(async () => {
    const response = await api.getBooks()
    if (response.kind === "ok") {
      setBooks(response.books)
    } else {
      console.error(`Error fetching books: ${JSON.stringify(response)}`)
    }
  }, [])

  const toggleLikedOnly = useCallback(() => {
    setLikedOnly((prev) => !prev)
  }, [])

  const toggleLike = useCallback(
    (book: BookItem) => {
      if (liked.some((id) => id === book.id)) {
        setLiked((prev) => prev.filter((id) => id !== book.id))
      } else {
        setLiked((prev) => [...prev, book.id])
      }
    },
    [liked],
  )

  const hasLiked = useCallback(
    (book: BookItem) => liked.some((id) => id === book.id),
    [liked],
  )

  const booksForList = useMemo(() => {
    return likedOnly ? books.filter((book) => liked.includes(book.id)) : books
  }, [books, liked, likedOnly])

  const value = {
    totalBooks: books.length,
    totalLiked: liked.length,
    booksForList,
    fetchBooks,
    likedOnly,
    toggleLikedOnly,
    hasLiked,
    toggleLike,
  }

  return <BookContext.Provider value={value}>{children}</BookContext.Provider>
}

export const useBooks = () => {
  const context = useContext(BookContext)
  if (!context) throw new Error("useBooks must be used within a BookProvider")
  return context
}

// A helper hook to extract and format book details
export const useBook = (book: BookItem) => {
  const { hasLiked } = useBooks()

  const isLiked = hasLiked(book)

  let datePublished
  try {
    const formatted = formatDate(book.publishedDate)
    datePublished = {
      textLabel: formatted,
      accessibilityLabel: `Published ${formatted}`,
    }
  } catch {
    datePublished = { textLabel: "", accessibilityLabel: "" }
  }

  const pageInfo = {
    textLabel: `${book.pageCount} pages`,
    accessibilityLabel: `${book.pageCount} pages`,
  }

  return {
    isLiked,
    datePublished,
    pageInfo,
  }
}
