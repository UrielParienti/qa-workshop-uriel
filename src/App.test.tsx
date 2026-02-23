import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

const mockTodos = [
  { userId: 1, id: 1, title: 'Buy groceries', completed: false },
  { userId: 1, id: 2, title: 'Walk the dog', completed: true },
  { userId: 1, id: 3, title: 'Read a book', completed: false },
]

function mockFetchSuccess() {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve(mockTodos),
  })
}

function mockFetchFailure() {
  global.fetch = vi.fn().mockResolvedValue({
    ok: false,
    status: 500,
  })
}

beforeEach(() => {
  vi.restoreAllMocks()
})

describe('App', () => {
  describe('loading state', () => {
    it('shows loading indicator while fetching todos', () => {
      global.fetch = vi.fn().mockReturnValue(new Promise(() => {}))
      render(<App />)

      expect(screen.getByTestId('loading-state')).toBeInTheDocument()
      expect(screen.getByText('Loading...')).toBeInTheDocument()
    })
  })

  describe('error state', () => {
    it('shows error message when fetch fails', async () => {
      mockFetchFailure()
      render(<App />)

      await waitFor(() => {
        expect(screen.getByTestId('error-state')).toBeInTheDocument()
      })
    })
  })

  describe('todo list', () => {
    it('renders all todos after loading', async () => {
      mockFetchSuccess()
      render(<App />)

      await waitFor(() => {
        expect(screen.getByTestId('todo-list')).toBeInTheDocument()
      })

      for (const todo of mockTodos) {
        expect(screen.getByTestId(`todo-item-${todo.id}`)).toBeInTheDocument()
        expect(screen.getByTestId(`todo-title-${todo.id}`)).toHaveTextContent(todo.title)
      }
    })

    it('renders a checkbox for each todo with correct data-testid', async () => {
      mockFetchSuccess()
      render(<App />)

      await waitFor(() => {
        expect(screen.getByTestId('todo-list')).toBeInTheDocument()
      })

      for (const todo of mockTodos) {
        const checkbox = screen.getByTestId(`todo-checkbox-${todo.id}`)
        expect(checkbox).toBeInTheDocument()
        expect(checkbox).toHaveAttribute('type', 'checkbox')
      }
    })

    it('reflects the initial completed state of each checkbox', async () => {
      mockFetchSuccess()
      render(<App />)

      await waitFor(() => {
        expect(screen.getByTestId('todo-list')).toBeInTheDocument()
      })

      expect(screen.getByTestId('todo-checkbox-1')).not.toBeChecked()
      expect(screen.getByTestId('todo-checkbox-2')).toBeChecked()
      expect(screen.getByTestId('todo-checkbox-3')).not.toBeChecked()
    })

    it('toggles a checkbox when clicked', async () => {
      mockFetchSuccess()
      const user = userEvent.setup()
      render(<App />)

      await waitFor(() => {
        expect(screen.getByTestId('todo-list')).toBeInTheDocument()
      })

      const checkbox = screen.getByTestId('todo-checkbox-1')
      expect(checkbox).not.toBeChecked()

      await user.click(checkbox)
      expect(checkbox).toBeChecked()

      await user.click(checkbox)
      expect(checkbox).not.toBeChecked()
    })

    it('renders app title with correct data-testid', async () => {
      mockFetchSuccess()
      render(<App />)

      await waitFor(() => {
        expect(screen.getByTestId('app-title')).toBeInTheDocument()
      })
    })
  })
})
