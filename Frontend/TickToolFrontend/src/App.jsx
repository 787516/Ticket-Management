import { useEffect, useState } from 'react';
import './App.css';
import { createTicket, deleteTicket, getTickets, updateTicketStatus } from './services/ticketService';

const initialForm = {
  customer_name: '',
  customer_email: '',
  subject: '',
  category: 'Technical',
  priority: 'Medium',
  status: 'Open',
  assigned_to: '',
};

function App() {
  const [tickets, setTickets] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadTickets = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getTickets({ search, status: statusFilter, priority: priorityFilter });
      setTickets(response.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load tickets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessMessage('');

    try {
      await createTicket(form);
      setSuccessMessage('Ticket created successfully');
      setForm(initialForm);
      await loadTickets();
    } catch (err) {
      setError(err.message || 'Unable to create ticket');
    }
  };

  const handleStatusChange = async (ticketId, status) => {
    try {
      await updateTicketStatus(ticketId, status);
      setSuccessMessage('Status updated');
      await loadTickets();
    } catch (err) {
      setError(err.message || 'Unable to update status');
    }
  };

  const handleDelete = async (ticketId) => {
    if (!window.confirm('Delete this ticket?')) {
      return;
    }

    try {
      await deleteTicket(ticketId);
      setSuccessMessage('Ticket deleted');
      await loadTickets();
    } catch (err) {
      setError(err.message || 'Unable to delete ticket');
    }
  };

  const handleFilter = async (event) => {
    event.preventDefault();
    await loadTickets();
  };

  return (
    <div className="app-shell">
      <header className="hero-card">
        <div>
          <p className="eyebrow">Support Ticket Management</p>
          <h1>Create, search, and update support tickets</h1>
          <p className="hero-copy">A compact MERN-style module with MySQL-backed CRUD and soft-delete support.</p>
        </div>
      </header>

      <section className="panel-grid">
        <form className="panel" onSubmit={handleSubmit}>
          <h2>Create new ticket</h2>
          <div className="form-grid">
            <label>
              Customer name
              <input value={form.customer_name} onChange={(event) => setForm({ ...form, customer_name: event.target.value })} required />
            </label>
            <label>
              Email
              <input value={form.customer_email} onChange={(event) => setForm({ ...form, customer_email: event.target.value })} />
            </label>
            <label>
              Subject
              <input value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} required />
            </label>
            <label>
              Category
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required>
                <option value="Technical">Technical</option>
                <option value="Billing">Billing</option>
                <option value="General">General</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label>
              Priority
              <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })} required>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </label>
            <label>
              Status
              <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} required>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
                <option value="Closed">Closed</option>
              </select>
            </label>
            <label>
              Assigned to
              <input value={form.assigned_to} onChange={(event) => setForm({ ...form, assigned_to: event.target.value })} />
            </label>
          </div>
          <button className="primary-btn" type="submit">Create ticket</button>
        </form>

        <div className="panel">
          <div className="panel-header">
            <h2>Ticket list</h2>
            <span>{tickets.length} tickets</span>
          </div>

          <form className="filters" onSubmit={handleFilter}>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by customer or subject" />
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="">All statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
            <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
              <option value="">All priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
            <button type="submit">Apply</button>
          </form>

          {error ? <p className="message error">{error}</p> : null}
          {successMessage ? <p className="message success">{successMessage}</p> : null}

          {loading ? <p>Loading tickets...</p> : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Subject</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Assigned</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((ticket) => (
                    <tr key={ticket.id}>
                      <td>{ticket.customer_name}</td>
                      <td>{ticket.subject}</td>
                      <td>{ticket.category}</td>
                      <td>{ticket.priority}</td>
                      <td>
                        <select value={ticket.status} onChange={(event) => handleStatusChange(ticket.id, event.target.value)}>
                          <option value="Open">Open</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </td>
                      <td>{ticket.assigned_to || '—'}</td>
                      <td>{new Date(ticket.created_at).toLocaleDateString()}</td>
                      <td>
                        <button type="button" className="danger-btn" onClick={() => handleDelete(ticket.id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default App;
