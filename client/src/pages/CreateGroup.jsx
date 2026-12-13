import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Users, Loader2, Copy, Check } from "lucide-react";
import api from "../services/api";

function CreateGroup() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [memberName, setMemberName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdGroup, setCreatedGroup] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/api/groups", {
        name,
        memberName,
      });

      const { group, member } = response.data;

      sessionStorage.setItem(
        `splitsnap-member-${group.id}`,
        JSON.stringify(member)
      );

      setCreatedGroup(group);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create group"
      );
    } finally {
      setLoading(false);
    }
  };

  const copyInviteCode = async () => {
    await navigator.clipboard.writeText(createdGroup.inviteCode);
    setCopied(true);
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

          {!createdGroup ? (
            <>
              <div className="w-12 h-12 rounded-xl bg-violet-500/15 flex items-center justify-center mb-6">
                <Users className="text-violet-400" />
              </div>

              <h1 className="text-3xl font-bold mb-2">
                Create a group
              </h1>

              <p className="text-slate-400 mb-8">
                Start sharing expenses with your friends.
              </p>

              <form onSubmit={handleSubmit} className="space-y-5">

                <div>
                  <label className="block text-sm text-slate-300 mb-2">
                    Group name
                  </label>

                  <input
                    type="text"
                    placeholder="e.g. Goa Trip"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    maxLength={60}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-sm text-slate-300 mb-2">
                    Your name
                  </label>

                  <input
                    type="text"
                    placeholder="Enter your name"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    required
                    maxLength={40}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-violet-500"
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
                      Creating...
                    </>
                  ) : (
                    "Create group"
                  )}
                </button>

              </form>
            </>
          ) : (
            <>
              <div className="w-12 h-12 rounded-xl bg-green-500/15 flex items-center justify-center mb-6">
                <Check className="text-green-400" />
              </div>

              <h1 className="text-2xl font-bold mb-2">
                Group created!
              </h1>

              <p className="text-slate-400 mb-6">
                {createdGroup.name} is ready. Invite your friends using this code.
              </p>

              <div className="bg-slate-950 border border-slate-700 rounded-xl p-4 mb-6">
                <p className="text-xs text-slate-400 mb-2">
                  INVITE CODE
                </p>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm break-all">
                    {createdGroup.inviteCode}
                  </span>

                  <button
                    onClick={copyInviteCode}
                    className="text-violet-400 hover:text-violet-300 shrink-0"
                  >
                    {copied ? <Check size={20} /> : <Copy size={20} />}
                  </button>
                </div>
              </div>

              <button
                onClick={() =>
                  navigate(`/group/${createdGroup.id}`)
                }
                className="w-full bg-violet-600 hover:bg-violet-500 rounded-xl py-3 font-semibold"
              >
                Open group dashboard
              </button>
            </>
          )}

        </div>
      </div>
    </div>
  );
}

export default CreateGroup;