import React, { useEffect, useMemo, useState } from "react";
import "./App.css";
import {
  createRecord,
  deleteRecord as deleteApiRecord,
  getRecords,
  updateRecord,
} from "./api.js";

const EMPTY_ROWS = [];

const modules = {
  Residents: {
    icon: "👥", title: "Residents", description: "Manage society residents and their flat details.",
    fields: [
      ["name", "Full Name", "text"], ["email", "Email", "email"],
      ["phone", "Phone", "text"], ["flat", "Flat Number", "text"],
      ["building", "Building", "text"], ["status", "Status", "select", ["Active", "Inactive"]]
    ]
  },
  "Buildings & Flats": {
    icon: "🏢", title: "Buildings & Flats", description: "Manage buildings, flats and occupancy.",
    fields: [
      ["flat", "Flat Number", "text"], ["building", "Building", "text"],
      ["floor", "Floor", "number"], ["type", "Flat Type", "select", ["1 BHK", "2 BHK", "3 BHK", "4 BHK"]],
      ["owner", "Owner / Resident", "text"], ["status", "Occupancy", "select", ["Occupied", "Vacant"]]
    ]
  },
  "Maintenance Bills": {
    icon: "₹", title: "Maintenance Bills", description: "Generate and track monthly maintenance bills.",
    fields: [
      ["flat", "Flat Number", "text"], ["resident", "Resident Name", "text"],
      ["month", "Billing Month", "month"], ["amount", "Amount (₹)", "number"],
      ["dueDate", "Due Date", "date"], ["status", "Status", "select", ["Pending", "Paid", "Overdue"]]
    ]
  },
  Payments: {
    icon: "💳", title: "Payments", description: "Record and review maintenance payments.",
    fields: [
      ["resident", "Resident Name", "text"], ["flat", "Flat Number", "text"],
      ["amount", "Amount (₹)", "number"], ["date", "Payment Date", "date"],
      ["method", "Payment Method", "select", ["UPI", "Cash", "Bank Transfer", "Card"]],
      ["reference", "Transaction Reference", "text"]
    ]
  },
  Complaints: {
    icon: "🛠️", title: "Complaints", description: "Track resident complaints and assign maintenance staff.",
    fields: [
      ["title", "Complaint Title", "text"], ["flat", "Flat Number", "text"],
      ["category", "Category", "select", ["Plumbing", "Electrical", "Lift", "Cleaning", "Security", "Other"]],
      ["assignedTo", "Assigned Staff", "text"],
      ["priority", "Priority", "select", ["Low", "Medium", "High"]],
      ["status", "Status", "select", ["Pending", "In Progress", "Resolved", "Verified"]]
    ]
  },
  Visitors: {
    icon: "🚪", title: "Visitors", description: "Record visitor entry and exit at the society gate.",
    fields: [
      ["name", "Visitor Name", "text"], ["phone", "Phone Number", "text"],
      ["flat", "Visiting Flat", "text"], ["purpose", "Purpose", "text"],
      ["entry", "Entry Time", "datetime-local"], ["exit", "Exit Time", "datetime-local"],
      ["status", "Visit Status", "select", ["Inside", "Exited"]]
    ]
  },
  Notices: {
    icon: "📢", title: "Notices", description: "Publish announcements for society residents.",
    fields: [
      ["title", "Notice Title", "text"], ["category", "Category", "select", ["General", "Maintenance", "Event", "Emergency"]],
      ["date", "Publish Date", "date"], ["description", "Notice Description", "textarea"]
    ]
  },
  Staff: {
    icon: "🧑‍🔧", title: "Staff", description: "Manage security and maintenance staff.",
    fields: [
      ["name", "Staff Name", "text"], ["phone", "Phone Number", "text"],
      ["role", "Staff Role", "select", ["Security", "Maintenance", "Housekeeping", "Electrician", "Plumber"]],
      ["shift", "Shift", "select", ["Morning", "Evening", "Night", "Full Day"]],
      ["status", "Status", "select", ["Active", "Inactive"]]
    ]
  }
};

const allModuleNames = Object.keys(modules);

function App() {
  const [active, setActive] = useState("Dashboard");
  const [data, setData] = useState(() => Object.fromEntries(allModuleNames.map(key => [key, []])));
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let activeRequest = true;
    const loadRecords = async () => {
      try {
        const records = await Promise.all(allModuleNames.map(async name => [name, await getRecords(name)]));
        if (activeRequest) setData(previous => ({ ...previous, ...Object.fromEntries(records) }));
      } catch (error) {
        if (activeRequest) {
          setNotice(error.message);
          setNoticeError(true);
        }
      }
    };
    loadRecords();
    return () => { activeRequest = false; };
  }, []);

  const current = modules[active];
  const rows = current ? data[active] : EMPTY_ROWS;
  const filtered = useMemo(() => rows.filter(row =>
    Object.values(row).some(value => String(value ?? "").toLowerCase().includes(search.toLowerCase()))
  ), [rows, search]);

  const navItems = ["Dashboard", ...allModuleNames, "Reports"];
  const canCreate = true;
  const quickActions = ["Residents", "Maintenance Bills", "Complaints", "Visitors"];

  const refreshModule = async name => {
    const records = await getRecords(name);
    setData(previous => ({ ...previous, [name]: records }));
  };

  const openAdd = () => {
    setEditing(null);
    setForm({});
    setModal(true);
  };

  const openEdit = row => {
    setEditing(row.id);
    setForm({ ...row });
    setModal(true);
  };

  const saveRecord = event => {
    event.preventDefault();
    const persist = async () => {
      setBusy(true);
      try {
        const record = { ...form };
        if (editing !== null) await updateRecord(active, editing, record);
        else await createRecord(active, record);
        await refreshModule(active);
        setNotice(editing !== null ? "Record updated successfully." : "New record added successfully.");
        setNoticeError(false);
        setModal(false);
      } catch (error) {
        setNotice(error.message);
        setNoticeError(true);
      } finally {
        setBusy(false);
      }
    };
    persist();
  };

  const deleteRecord = async id => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    try {
      await deleteApiRecord(active, id);
      await refreshModule(active);
      setNotice("Record deleted.");
      setNoticeError(false);
    } catch (error) {
      setNotice(error.message);
      setNoticeError(true);
    }
  };

  const changeStatus = async (id, value) => {
    try {
      await updateRecord(active, id, { status: value });
      await refreshModule(active);
      setNotice("Status updated.");
      setNoticeError(false);
    } catch (error) {
      setNotice(error.message);
      setNoticeError(true);
    }
  };

  const totalResidents = data.Residents.length;
  const totalFlats = data["Buildings & Flats"].length;
  const pendingComplaints = data.Complaints.filter(x => ["Pending", "In Progress"].includes(x.status)).length;
  const paidAmount = data.Payments.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  const pendingBills = data["Maintenance Bills"].filter(x => x.status !== "Paid").length;
  const money = value => "₹" + Number(value).toLocaleString("en-IN");

  const exportCSV = () => {
    const headers = current.fields.map(field => field[1]);
    const keys = current.fields.map(field => field[0]);
    const csv = [headers, ...rows.map(row => keys.map(key => String(row[key] ?? "").replaceAll('"', '""')))]
      .map(line => line.map(value => '"' + value + '"').join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = active.replaceAll(" ", "_") + ".csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">⌂</div>
          <div><h2>Apartment Society Management System</h2><span>MANAGEMENT PORTAL</span></div>
        </div>
        <div className="menu-label">MAIN MENU</div>
        <nav>
          {navItems.map(name => (
            <button key={name} className={`nav-item ${active === name ? "active" : ""}`}
              onClick={() => { setActive(name); setSearch(""); setNotice(""); setNoticeError(false); }}>
              <span className="nav-icon">{name === "Dashboard" ? "▦" : name === "Reports" ? "📊" : modules[name].icon}</span>
              {name}
              {name === "Complaints" && <span className="menu-count">{pendingComplaints}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon">💬</div><strong>Need assistance?</strong>
            <p>Contact your society support team.</p>
            <button onClick={() => alert("Please contact your society administrator.")}>Get Support</button>
          </div>
          <div className="profile"><div className="avatar">S</div><div><strong>Society Manager</strong><span>Management Portal</span></div></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div><div className="breadcrumb">Pages / {active}</div><h1>{active}</h1></div>
          <div className="top-actions">
            <div className="search-box">⌕ <input placeholder="Search anything..." value={search} onChange={e => setSearch(e.target.value)} /></div>
            {navItems.includes("Complaints") && <button className="notification" onClick={() => setActive("Complaints")}>♧</button>}
            <div className="top-avatar">S</div>
          </div>
        </header>

        {notice && <div role={noticeError ? "alert" : "status"} className={`toast${noticeError ? " toast-error" : ""}`} onClick={() => setNotice("")}>{noticeError ? "⚠" : "✓"} {notice} <span>×</span></div>}

        {active === "Dashboard" && (
          <>
            <section className="welcome-row">
              <div><h2>Welcome to your society 👋</h2><p>Here's what's happening in your society today.</p></div>
              <button className="primary-button" onClick={() => { setActive("Residents"); openAdd(); }}>＋ Add New Resident</button>
            </section>
            <section className="stats-grid">
              {[
                ["Total Residents", totalResidents, "👥", "Registered residents"],
                ["Total Flats", totalFlats, "🏢", "Flat records"],
                ["Pending Complaints", pendingComplaints, "🛠️", "Need attention"],
                ["Payments Received", money(paidAmount), "💰", "Recorded payments"]
              ].map(item => <article className="stat-card" key={item[0]}>
                <div className="stat-top"><span>{item[0]}</span><div className="stat-icon">{item[2]}</div></div>
                <h2>{item[1]}</h2><p>{item[3]}</p>
              </article>)}
            </section>
            <section className="content-grid">
              <article className="panel">
                <div className="panel-heading"><div><h3>Recent Complaints</h3><p>Latest resident issues</p></div><button className="text-button" onClick={() => setActive("Complaints")}>Manage →</button></div>
                {data.Complaints.slice(0, 5).map(item => <div className="complaint-row" key={item.id}>
                  <div className="complaint-symbol">🛠️</div><div className="complaint-info"><strong>{item.title}</strong><span>Flat {item.flat} · {item.priority}</span></div><span className={`status ${item.status.toLowerCase().replace(" ", "-")}`}>{item.status}</span>
                </div>)}
                {data.Complaints.length === 0 && <p className="empty">No complaints recorded.</p>}
              </article>
              <article className="panel">
                <div className="panel-heading"><div><h3>Maintenance Overview</h3><p>Bill and payment status</p></div><button className="text-button" onClick={() => setActive("Maintenance Bills")}>Bills →</button></div>
                <div className="collection-total">{money(paidAmount)}</div><span className="collection-caption">Total payments recorded</span>
                <div className="collection-details"><div>Pending bills <strong>{pendingBills}</strong></div><div>Payments <strong>{data.Payments.length}</strong></div></div>
                <button className="outline-button" onClick={() => setActive("Payments")}>View payments →</button>
              </article>
            </section>
            <section className="bottom-grid">
              {quickActions.length > 0 && <article className="panel"><div className="panel-heading"><div><h3>Quick Actions</h3><p>Common management tasks</p></div></div>
                <div className="quick-actions">
                  {quickActions.map(name => <button key={name} onClick={() => { setActive(name); openAdd(); }}>＋ {name}</button>)}
                </div>
              </article>}
              <article className="panel"><div className="panel-heading"><div><h3>Society Notices</h3><p>Latest announcements</p></div><button className="text-button" onClick={() => setActive("Notices")}>View all →</button></div>
                {data.Notices.slice(0, 3).map(item => <div className="notice-item" key={item.id}><span>📢</span><div><strong>{item.title}</strong><p>{item.date}</p></div></div>)}
                {data.Notices.length === 0 && <p className="empty">No notices published.</p>}
              </article>
            </section>
          </>
        )}

        {current && (
          <section className="module-content">
            <div className="module-toolbar">
              <div><h2>{current.title}</h2><p>{current.description}</p></div>
              <div className="toolbar-actions"><button className="outline-button export-button" onClick={exportCSV}>↓ Export CSV</button>{canCreate && <button className="primary-button" onClick={openAdd}>＋ Add {active === "Notices" ? "Notice" : active === "Visitors" ? "Visitor" : "New Record"}</button>}</div>
            </div>
            <div className="table-panel">
              <div className="table-top"><div><strong>{filtered.length} Records</strong><span> · Manage your {active.toLowerCase()}</span></div><input className="table-search" placeholder="Search records..." value={search} onChange={e => setSearch(e.target.value)} /></div>
              <div className="table-scroll">
                <table><thead><tr>{current.fields.map(field => <th key={field[0]}>{field[1]}</th>)}<th>Actions</th></tr></thead>
                  <tbody>
                    {filtered.map(row => <tr key={row.id}>
                      {current.fields.map(field => <td key={field[0]}>
                        {field[0] === "status" ? <span className={`status ${String(row[field[0]]).toLowerCase().replace(" ", "-")}`}>{row[field[0]]}</span> :
                          field[0] === "description" ? <span className="description-cell">{row[field[0]]}</span> : (row[field[0]] || "—")}
                      </td>)}
                      <td><div className="row-actions">
                        <button title="Edit" onClick={() => openEdit(row)}>✎</button><button title="Delete" onClick={() => deleteRecord(row.id)}>🗑</button>
                        {active === "Visitors" && row.status === "Inside" && <button title="Mark exit" onClick={() => changeStatus(row.id, "Exited")}>✓ Exit</button>}
                        {active === "Complaints" && row.status === "Pending" && <button title="Start work" onClick={() => changeStatus(row.id, "In Progress")}>Start</button>}
                        {active === "Complaints" && row.status === "In Progress" && <button title="Resolve complaint" onClick={() => changeStatus(row.id, "Resolved")}>Resolve</button>}
                        {active === "Complaints" && row.status === "Resolved" && <button title="Verify resolution" onClick={() => changeStatus(row.id, "Verified")}>Verify</button>}
                      </div></td>
                    </tr>)}
                  </tbody>
                </table>
                {filtered.length === 0 && <div className="empty-state"><span>📂</span><strong>No records found</strong><p>Try another search or add a new record.</p>{canCreate && <button className="primary-button" onClick={openAdd}>＋ Add Record</button>}</div>}
              </div>
            </div>
          </section>
        )}

        {active === "Reports" && (
          <section className="module-content">
            <div className="module-toolbar"><div><h2>Society Reports</h2><p>Overview of society operations and records.</p></div><button className="outline-button" onClick={() => window.print()}>Print Report</button></div>
            <div className="stats-grid">
              {[["Residents", totalResidents], ["Flats", totalFlats], ["Total Payments", money(paidAmount)], ["Pending Bills", pendingBills], ["Open Complaints", pendingComplaints], ["Visitors Inside", data.Visitors.filter(x => x.status === "Inside").length]].map(x => <article className="stat-card" key={x[0]}><div className="stat-top">{x[0]}</div><h2>{x[1]}</h2></article>)}
            </div>
            <div className="panel report-panel"><h3>Complaint Status Summary</h3>
              {["Pending", "In Progress", "Resolved", "Verified"].map(status => <div className="report-line" key={status}><span>{status}</span><strong>{data.Complaints.filter(x => x.status === status).length}</strong></div>)}
            </div>
          </section>
        )}

        <footer>© 2026 Apartment Society Management System · Apartment Society Management System <span>Made for smarter communities</span></footer>
      </main>

      {modal && current && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(false); }}>
          <form className="record-modal" onSubmit={saveRecord}>
            <div className="modal-heading"><div><h2>{editing !== null ? "Edit Record" : "Add New Record"}</h2><p>{active}</p></div><button type="button" onClick={() => setModal(false)}>✕</button></div>
            <div className="form-grid">
              {current.fields.map(([key, label, type, options]) => <label className={type === "textarea" ? "full-field" : ""} key={key}>
                <span>{label}</span>
                {type === "select" ? <select required value={form[key] || ""} onChange={e => setForm({ ...form, [key]: e.target.value })}>
                  <option value="">Select {label}</option>{options.map(option => <option key={option}>{option}</option>)}
                </select> : type === "textarea" ? <textarea required rows="4" value={form[key] || ""} onChange={e => setForm({ ...form, [key]: e.target.value })} /> :
                  <input required={key !== "exit" && key !== "reference"} type={type} min={type === "number" ? "0" : undefined} value={form[key] || ""} onChange={e => setForm({ ...form, [key]: e.target.value })} />}
              </label>)}
            </div>
            <div className="modal-actions"><button type="button" className="outline-button" onClick={() => setModal(false)}>Cancel</button><button className="primary-button" disabled={busy} type="submit">{busy ? "Saving…" : editing !== null ? "Save Changes" : "Add Record"}</button></div>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
