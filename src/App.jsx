import MapView from "./MapView";
import "./App.css";

function App() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">⌖</div>
          <div>
            <h1>FleetTrack</h1>
            <p>Smart Transportation System</p>
          </div>
        </div>

        <div className="member-tag">
          <span className="status-dot" />
          GPS & Maps Module
        </div>
      </header>

      <main className="dashboard">
        <section className="welcome">
          <div>
            <p className="eyebrow">VEHICLE OPERATIONS</p>
            <h2>GPS & Vehicle Tracking</h2>
            <p className="welcome-text">
              Monitor vehicle location and plan driving routes.
            </p>
          </div>
          <div className="welcome-icon">◎</div>
        </section>

        <MapView />
        
        <footer className="footer">
          <span>FleetTrack · Member 2</span>
          <span>OpenStreetMap · Leaflet</span>
        </footer>
      </main>
    </div>
  );
}

export default App;