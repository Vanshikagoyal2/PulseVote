import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, fontFamily: 'monospace', color: '#b91c1c', whiteSpace: 'pre-wrap' }}>
          <h2 style={{ color: '#111' }}>Runtime error</h2>
          {String(this.state.error && (this.state.error.stack || this.state.error.message || this.state.error))}
        </div>
      )
    }
    return this.props.children
  }
}