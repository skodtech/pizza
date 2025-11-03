/**
 * This Api class lets you define an API endpoint and methods to request
 * data and process it.
 *
 * See the [Backend API Integration](https://docs.infinite.red/ignite-cli/boilerplate/app/services/#backend-api-integration)
 * documentation for more details.
 */
import { ApiResponse, ApisauceInstance, create } from "apisauce"

import Config from "@/config"
import type { BookItem, EpisodeItem } from "@/services/api/types"

import { GeneralApiProblem, getGeneralApiProblem } from "./apiProblem"
import type { ApiConfig, ApiFeedResponse } from "./types"

/**
 * Configuring the apisauce instance.
 */
export const DEFAULT_API_CONFIG: ApiConfig = {
  url: Config.API_URL,
  timeout: 10000,
}

/**
 * Manages all requests to the API. You can use this class to build out
 * various requests that you need to call from your backend API.
 */
export class Api {
  apisauce: ApisauceInstance
  config: ApiConfig

  /**
   * Set up our API instance. Keep this lightweight!
   */
  constructor(config: ApiConfig = DEFAULT_API_CONFIG) {
    this.config = config
    this.apisauce = create({
      baseURL: this.config.url,
      timeout: this.config.timeout,
      headers: {
        Accept: "application/json",
      },
    })
  }

  /**
   * Gets a list of recent React Native Radio episodes.
   */
  async getEpisodes(): Promise<{ kind: "ok"; episodes: EpisodeItem[] } | GeneralApiProblem> {
    // make the api call
    const response: ApiResponse<ApiFeedResponse> = await this.apisauce.get(
      `api.json?rss_url=https%3A%2F%2Ffeeds.simplecast.com%2FhEI_f9Dx`,
    )

    // the typical ways to die when calling an api
    if (!response.ok) {
      const problem = getGeneralApiProblem(response)
      if (problem) return problem
    }

    // transform the data into the format we are expecting
    try {
      const rawData = response.data

      // This is where we transform the data into the shape we expect for our model.
      const episodes: EpisodeItem[] =
        rawData?.items.map((raw) => ({
          ...raw,
        })) ?? []

      return { kind: "ok", episodes }
    } catch (e) {
      if (__DEV__ && e instanceof Error) {
        console.error(`Bad data: ${e.message}\n${response.data}`, e.stack)
      }
      return { kind: "bad-data" }
    }
  }

  /**
   * Gets a list of books (mock data for demo purposes).
   */
  async getBooks(): Promise<{ kind: "ok"; books: BookItem[] } | GeneralApiProblem> {
    // For now, return mock data. In a real app, this would call an actual API endpoint
    try {
      const books: BookItem[] = [
        {
          id: "1",
          title: "The Great Gatsby",
          author: "F. Scott Fitzgerald",
          thumbnail: "https://covers.openlibrary.org/b/id/7222246-L.jpg",
          description: "The story of the mysteriously wealthy Jay Gatsby and his love for the beautiful Daisy Buchanan.",
          publishedDate: "1925-04-10",
          pageCount: 180,
          categories: ["Fiction", "Classic"],
          rating: 4.5,
        },
        {
          id: "2",
          title: "To Kill a Mockingbird",
          author: "Harper Lee",
          thumbnail: "https://covers.openlibrary.org/b/id/8228691-L.jpg",
          description: "The unforgettable novel of a childhood in a sleepy Southern town and the crisis of conscience that rocked it.",
          publishedDate: "1960-07-11",
          pageCount: 324,
          categories: ["Fiction", "Classic"],
          rating: 4.8,
        },
        {
          id: "3",
          title: "1984",
          author: "George Orwell",
          thumbnail: "https://covers.openlibrary.org/b/id/7222246-L.jpg",
          description: "A dystopian social science fiction novel and cautionary tale about the dangers of totalitarianism.",
          publishedDate: "1949-06-08",
          pageCount: 328,
          categories: ["Fiction", "Dystopian"],
          rating: 4.7,
        },
        {
          id: "4",
          title: "Pride and Prejudice",
          author: "Jane Austen",
          thumbnail: "https://covers.openlibrary.org/b/id/8235174-L.jpg",
          description: "A romantic novel of manners that follows the character development of Elizabeth Bennet.",
          publishedDate: "1813-01-28",
          pageCount: 432,
          categories: ["Fiction", "Romance", "Classic"],
          rating: 4.6,
        },
        {
          id: "5",
          title: "The Catcher in the Rye",
          author: "J.D. Salinger",
          thumbnail: "https://covers.openlibrary.org/b/id/6968770-L.jpg",
          description: "The experiences of a young teenager in New York City after being expelled from prep school.",
          publishedDate: "1951-07-16",
          pageCount: 277,
          categories: ["Fiction", "Coming of Age"],
          rating: 4.2,
        },
        {
          id: "6",
          title: "The Hobbit",
          author: "J.R.R. Tolkien",
          thumbnail: "https://covers.openlibrary.org/b/id/8235174-L.jpg",
          description: "A fantasy novel about the quest of home-loving Bilbo Baggins to win a share of the treasure guarded by a dragon.",
          publishedDate: "1937-09-21",
          pageCount: 310,
          categories: ["Fiction", "Fantasy"],
          rating: 4.7,
        },
        {
          id: "7",
          title: "Harry Potter and the Philosopher's Stone",
          author: "J.K. Rowling",
          thumbnail: "https://covers.openlibrary.org/b/id/8235174-L.jpg",
          description: "The first novel in the Harry Potter series, following Harry Potter's first year at Hogwarts School of Witchcraft and Wizardry.",
          publishedDate: "1997-06-26",
          pageCount: 223,
          categories: ["Fiction", "Fantasy", "Young Adult"],
          rating: 4.9,
        },
        {
          id: "8",
          title: "The Lord of the Rings",
          author: "J.R.R. Tolkien",
          thumbnail: "https://covers.openlibrary.org/b/id/8235174-L.jpg",
          description: "An epic high-fantasy novel about the quest to destroy the One Ring.",
          publishedDate: "1954-07-29",
          pageCount: 1178,
          categories: ["Fiction", "Fantasy", "Epic"],
          rating: 4.8,
        },
      ]

      return { kind: "ok", books }
    } catch (e) {
      if (__DEV__ && e instanceof Error) {
        console.error(`Bad data: ${e.message}`, e.stack)
      }
      return { kind: "bad-data" }
    }
  }
}

// Singleton instance of the API for convenience
export const api = new Api()
