import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { DASHBOARD_PATH } from "../../constants";

export default function DestinationSearch({ role }) {
  const dialog = useRef(null);
  const opener = useRef(null);
  const trigger = useRef(null);
  const [query, setQuery] = useState("");
  function open() { opener.current = document.activeElement; setQuery(""); dialog.current.showModal(); }
  useEffect(() => {
    function shortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!dialog.current.open) open();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const destinations = [
    [role === "student" ? "Current and archived courses" : role === "faculty" ? "Assigned offerings and requests" : "Academic administration", DASHBOARD_PATH[role]],
    ["My profile", "/" + role + "/profile"],
    ...(role === "admin" ? [["Assign faculty", "/admin/dashboard?action=assign"], ["Enroll students", "/admin/dashboard?action=enroll"]] : []),
    ...(role === "student" ? [["Archived courses", "/dashboard?view=archived"]] : []),
    ...(role === "faculty" ? [["Request subject", "/faculty/dashboard?action=request"], ["Upload lecture", "/faculty/upload"], ["My lectures", "/faculty/lectures"]] : []),
  ].filter(([label]) => label.toLowerCase().includes(query.trim().toLowerCase()));
  return <><button ref={trigger} onClick={e => { e.currentTarget.focus(); open(); }} className="search-trigger" aria-label="Search navigation" title="Search navigation (Ctrl or Cmd + K)"><Search size={19}/></button>
    <dialog ref={dialog} aria-label="Search navigation" className="destination-dialog" onClose={() => (opener.current?.isConnected ? opener.current : trigger.current)?.focus()} onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
      <section><div className="panel-heading"><h2>Find a destination</h2><button onClick={() => dialog.current.close()}>Close</button></div>
      <input autoFocus type="search" aria-label="Filter destinations" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search this workspace"/>
      {destinations.map(([label, path]) => <Link key={path} to={path} onClick={() => dialog.current.close()}>{label}</Link>)}
      {!destinations.length && <p>No matching destinations. Try “profile”.</p>}</section>
    </dialog></>;
}
