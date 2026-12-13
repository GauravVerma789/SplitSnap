
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Users,
  Wallet,
  Receipt,
  Plus,
  LogOut,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

function Home() {
  const { user, logout } = useAuth();

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchGroups = async () => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("splitsnap-token");

      const response = await api.get("/api/groups/my-groups", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setGroups(response.data.groups || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load your groups"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleLogout = () => {
    logout();
  };

  const features = [
    {
      icon: Users,
      title: "Create groups",
      description: "Bring your friends together in one shared space.",
    },
    {
      icon: Receipt,
      title: "Track expenses",
      description: "Record who paid and split expenses easily.",
    },
    {
      icon: Wallet,
      title: "Settle smarter",
      description: "Know exactly who owes whom.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <nav className="max-w-6xl mx-auto px-6 py-6 flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">
          Split<span className="text-violet-400">Snap</span>
        </h1>

        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-400 hidden sm:block">
            Hi, {user?.name || "there"}
          </span>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 pt-16 pb-20">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-sm text-violet-300 mb-8">
            <Wallet size={16} />
            Smart group expense management
          </div>

          <h2 className="text-5xl md:text-7xl font-bold leading-tight">
            Trips are better.
            <span className="block text-violet-400">
              Money shouldn't complicate them.
            </span>
          </h2>

          <p className="text-lg text-slate-400 mt-7 max-w-xl leading-8">
            Track shared expenses, calculate balances and settle
            payments with your friends — all in one place.
          </p>

          <div className="flex flex-wrap gap-4 mt-10">
            <Link
              to="/create"
              className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 px-7 py-4 rounded-xl font-semibold transition"
            >
              Create a group
              <ArrowRight size={18} />
            </Link>

            <Link
              to="/join"
              className="border border-slate-700 hover:bg-slate-800 px-7 py-4 rounded-xl font-semibold transition"
            >
              Join a group
            </Link>
          </div>
        </div>

        {/* Saved Groups */}
        <section className="mt-24">
          <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
            <div>
              <h2 className="text-3xl font-bold">Your Groups</h2>
              <p className="text-slate-400 mt-2">
                Your saved expense-sharing groups
              </p>
            </div>

            <button
              onClick={fetchGroups}
              disabled={loading}
              className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="text-slate-400 py-10">
              Loading your groups...
            </div>
          ) : error ? (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-5">
              <p className="text-red-400">{error}</p>
              <button
                onClick={fetchGroups}
                className="text-sm text-white underline mt-3"
              >
                Try again
              </button>
            </div>
          ) : groups.length === 0 ? (
            <div className="border border-dashed border-slate-700 rounded-2xl p-10 text-center">
              <Users size={36} className="text-violet-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold">
                No groups yet
              </h3>
              <p className="text-slate-400 mt-2 mb-6">
                Create a group or join one using an invite code.
              </p>
              <Link
                to="/create"
                className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-500 px-5 py-3 rounded-xl font-semibold"
              >
                <Plus size={18} />
                Create your first group
              </Link>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {groups.map((group) => (
                <Link
                  key={group.id}
                  to={`/group/${group.id}`}
                  className="bg-slate-900 border border-slate-800 hover:border-violet-500/50 rounded-2xl p-6 transition group"
                >
                  <div className="flex justify-between items-start">
                    <div className="bg-violet-500/10 p-3 rounded-xl">
                      <Users className="text-violet-400" size={24} />
                    </div>

                    <ArrowRight
                      size={20}
                      className="text-slate-500 group-hover:text-violet-400 transition"
                    />
                  </div>

                  <h3 className="text-xl font-semibold mt-5">
                    {group.name}
                  </h3>

                  <p className="text-sm text-slate-400 mt-2">
                    {group.members?.length || 0} members
                  </p>

                  <p className="text-violet-400 text-sm font-medium mt-5">
                    Open group →
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-5 mt-24">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-7"
              >
                <Icon className="text-violet-400 mb-5" size={28} />

                <h3 className="text-xl font-semibold mb-3">
                  {feature.title}
                </h3>

                <p className="text-slate-400 leading-7">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export default Home;
