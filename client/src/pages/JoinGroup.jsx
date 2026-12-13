
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Users, Loader2 } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

function JoinGroup() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const token = sessionStorage.getItem("splitsnap-token");

      const response = await api.post(
        "/api/groups/join",
        {
          inviteCode: inviteCode.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const { group, member } = response.data;

      sessionStorage.setItem(
        `splitsnap-member-${group.id}`,
        JSON.stringify(member)
      );

      navigate(`/group/${group.id}`);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to join group"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-8"
        >
          <ArrowLeft size={18} />
          Back to home
        </Link>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8">
          <div className="w-12 h-12 rounded-xl bg-violet-500/15 flex items-center justify-center mb-6">
            <Users className="text-violet-400" />
          </div>

          <h1 className="text-3xl font-bold mb-2">
            Join a group
          </h1>

          <p className="text-slate-400 mb-2">
            Welcome, {user?.name || "there"}!
          </p>

          <p className="text-slate-400 mb-8">
            Enter your invite code to join your friends.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm text-slate-300 mb-2">
                Invite code
              </label>

              <input
                type="text"
                placeholder="Paste your invite code"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-violet-500 font-mono"
              />
            </div>

            {error && (
              <p className="text-red-400 text-sm">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-60 rounded-xl py-3 font-semibold flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Joining...
                </>
              ) : (
                "Join group"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default JoinGroup;
