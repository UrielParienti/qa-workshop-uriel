import { useEffect, useState } from 'react'
import './App.css'

interface Todo {
  userId: number
  id: number
  title: string
  completed: boolean
}

function App() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('https://jsonplaceholder.typicode.com/todos?_limit=10')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data: Todo[]) => setTodos(data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const toggleTodo = (id: number) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    )
  }

  if (loading) {
    return (
      <div className="app" data-testid="loading-state">
        <p>Loading...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="app" data-testid="error-state">
        <p>Error: {error}</p>
      </div>
    )
  }

  return (
    <div className="app">
      <h1 data-testid="app-title">QA Workshop – Todos</h1>
      <ul className="todo-list" data-testid="todo-list">
        {todos.map((todo) => (
          <li key={todo.id} className="todo-item" data-testid={`todo-item-${todo.id}`}>
            <label className="todo-label">
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => toggleTodo(todo.id)}
                data-testid={`todo-checkbox-${todo.id}`}
              />
              <span className={todo.completed ? 'completed' : ''} data-testid={`todo-title-${todo.id}`}>
                {todo.title}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default App
