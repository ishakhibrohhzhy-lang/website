import React, { useState, useEffect } from "react";
import { User } from "./types";
import { db, seedDatabaseIfEmpty } from "./lib/firebase";
import { collection, getDocs, limit, query } from "firebase/firestore";
import LoginScreen from "./components/LoginScreen";
import EmployeeDashboard from "./components/EmployeeDashboard";
import AdminDashboard from "./components/AdminDashboard";
import { RefreshCw, Clock } from "lucide-react";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [initLoading, setInitLoading] = useState(true);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Run self-healing and initial database seeding
        await seedDatabaseIfEmpty();

        // Automatically fetch the first available user from the database
        const usersRef = collection(db, "users");
        const q = query(usersRef, limit(1));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const firstUserDoc = querySnapshot.docs[0];
          const firstUser = { id: firstUserDoc.id, ...firstUserDoc.data() } as User;
          setUser(firstUser);
        }
      } catch (err) {
        console.error("Initialization error:", err);
      } finally {
        // Simulate a tiny fade duration to look polished
        setTimeout(() => {
          setInitLoading(false);
        }, 800);
      }
    };
    initializeApp();
  }, []);

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    setUser(null);
  };

  if (initLoading) {
    return (
      <div className="min-h-screen bg-indigo-900 flex flex-col items-center justify-center text-white px-4">
        <div className="bg-white/10 p-4 rounded-3xl backdrop-blur-md border border-white/20 flex flex-col items-center space-y-4 max-w-sm w-full text-center shadow-2xl">
          <div className="bg-white p-3 rounded-2xl text-indigo-900 shadow-md animate-pulse">
            <Clock className="h-10 w-10" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">Connecting to Database...</h1>
            <p className="text-xs text-indigo-200 mt-1">Initializing online attendance system & aligning geofence.</p>
          </div>
          <RefreshCw className="h-5 w-5 text-indigo-300 animate-spin" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  // Route based on role
  if (user.role === "admin" || user.role === "hr") {
    return <AdminDashboard user={user} onLogout={handleLogout} />;
  }

  return <EmployeeDashboard user={user} onLogout={handleLogout} />;
}
