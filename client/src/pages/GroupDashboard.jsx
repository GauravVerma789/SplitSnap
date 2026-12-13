import { useCallback, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Users,
  Receipt,
  RefreshCw,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
} from "lucide-react";

import api from "../services/api";
import { io } from "socket.io-client";

const formatMoney = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);

function GroupDashboard() {
  const { groupId } = useParams();

  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [expenseLoading, setExpenseLoading] = useState(false);
  const [expenseError, setExpenseError] = useState("");
  const [expenseSuccess, setExpenseSuccess] = useState("");

  const currentMember = JSON.parse(
    sessionStorage.getItem(`splitsnap-member-${groupId}`) || "null"
  );

  useEffect(() => {
    const token = sessionStorage.getItem("splitsnap-token");

    if (!token) return;

    const socket = io(import.meta.env.VITE_API_URL || "http://localhost:5100", {
      auth: { token },
    });

    socket.on("connect", () => {
      console.log("Socket connected:", socket.id);
      socket.emit("join_group", groupId);
    });

    socket.on("group_joined", (data) => {
      console.log("Joined group room:", data.groupId);
    });

    socket.on("group_error", (data) => {
      console.error("Group socket error:", data.message);
    });

    return () => {
      socket.disconnect();
    };
  }, [groupId]);

  const fetchDashboard = useCallback(async () => {
    try {
      setError("");

      const [
        groupResponse,
        expenseResponse,
        balanceResponse,
        settlementResponse,
      ] = await Promise.all([
        api.get(`/api/groups/${groupId}`),
        api.get(`/api/expenses/group/${groupId}`),
        api.get(`/api/balances/${groupId}`),
        api.get(`/api/settlements/${groupId}/suggestions`),
      ]);

      setGroup(groupResponse.data.group);
      setExpenses(expenseResponse.data.expenses);
      setBalances(balanceResponse.data.balances);
      setSuggestions(settlementResponse.data.suggestions);
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(err.response?.data?.message || "Unable to load group dashboard");
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    if (group?.members?.length) {
      const memberExists = group.members.some(
        (member) => member.id === currentMember?.id
      );

      setPaidBy(memberExists ? currentMember.id : group.members[0].id);
    }
  }, [group, currentMember?.id]);

  const totalExpenses = expenses.reduce(
    (total, expense) => total + expense.amount,
    0
  );

  const handleAddExpense = async (e) => {
    e.preventDefault();

    setExpenseError("");
    setExpenseSuccess("");

    const amountInPaise = Math.round(Number(amount) * 100);

    if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
      setExpenseError("Enter a valid amount.");
      return;
    }

    try {
      setExpenseLoading(true);

      await api.post("/api/expenses", {
        groupId,
        description: description.trim(),
        amount: amountInPaise,
        paidBy,
      });

      setDescription("");
      setAmount("");

      setExpenseSuccess("Expense added successfully!");

      await fetchDashboard();
    } catch (error) {
      setExpenseError(error.response?.data?.message || "Failed to add expense");
    } finally {
      setExpenseLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Loading dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-4 px-5">
        <p className="text-red-400">{error}</p>
        <button
          onClick={fetchDashboard}
          className="bg-violet-600 px-5 py-2 rounded-lg"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <nav className="border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-6 py-5 flex justify-between items-center">
          <Link to="/" className="text-2xl font-bold">
            Split<span className="text-violet-400">Snap</span>
          </Link>

          <button
            onClick={fetchDashboard}
            className="flex items-center gap-2 text-slate-400 hover:text-white"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="mb-9">
          <p className="text-sm text-violet-400 mb-2">GROUP DASHBOARD</p>

          <h1 className="text-4xl font-bold">{group?.name}</h1>

          <p className="text-slate-400 mt-2">
            Welcome, {currentMember?.name || "Member"}
          </p>
        </div>

        {/* Summary cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <Wallet className="text-violet-400 mb-4" />

            <p className="text-slate-400 text-sm">Total expenses</p>

            <h2 className="text-3xl font-bold mt-2">
              {formatMoney(totalExpenses)}
            </h2>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <Users className="text-violet-400 mb-4" />

            <p className="text-slate-400 text-sm">Group members</p>

            <h2 className="text-3xl font-bold mt-2">
              {group?.members?.length || 0}
            </h2>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <Receipt className="text-violet-400 mb-4" />

            <p className="text-slate-400 text-sm">Total transactions</p>

            <h2 className="text-3xl font-bold mt-2">{expenses.length}</h2>
          </div>
        </div>

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-7">
          <h2 className="text-xl font-semibold mb-2">Add a new expense</h2>

          <p className="text-sm text-slate-400 mb-6">
            Record a payment for your group.
          </p>

          <form
            onSubmit={handleAddExpense}
            className="grid md:grid-cols-3 gap-4"
          >
            <input
              type="text"
              placeholder="Expense description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              maxLength={100}
              className="bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-violet-500"
            />

            <input
              type="number"
              placeholder="Amount in ₹"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="0.01"
              step="0.01"
              required
              className="bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-violet-500"
            />

            <select
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              required
              className="bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-violet-500"
            >
              {group.members.map((member) => (
                <option key={member.id} value={member.id}>
                  Paid by {member.name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={expenseLoading}
              className="md:col-span-3 bg-violet-600 hover:bg-violet-500 disabled:opacity-60 rounded-xl py-3 font-semibold"
            >
              {expenseLoading ? "Adding..." : "Add Expense"}
            </button>
          </form>

          {expenseError && (
            <p className="text-red-400 text-sm mt-4">{expenseError}</p>
          )}

          {expenseSuccess && (
            <p className="text-green-400 text-sm mt-4">{expenseSuccess}</p>
          )}
        </section>

        <div className="grid lg:grid-cols-2 gap-7">
          {/* Members and balances */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-xl font-semibold mb-6">Members & balances</h2>

            <div className="space-y-5">
              {balances.map((member) => (
                <div
                  key={member.memberId}
                  className="flex justify-between items-center gap-4"
                >
                  <div>
                    <p className="font-medium">{member.name}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Paid {formatMoney(member.totalPaid)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className={`font-semibold ${
                        member.balance > 0
                          ? "text-green-400"
                          : member.balance < 0
                          ? "text-red-400"
                          : "text-slate-400"
                      }`}
                    >
                      {member.balance > 0 ? "+" : member.balance < 0 ? "-" : ""}
                      {formatMoney(Math.abs(member.balance))}
                    </p>

                    <p className="text-xs text-slate-500">
                      {member.balance > 0
                        ? "Gets back"
                        : member.balance < 0
                        ? "Owes"
                        : "Settled"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Settlement suggestions */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-xl font-semibold mb-6">
              Settlement suggestions
            </h2>

            {suggestions.length === 0 ? (
              <p className="text-slate-400">Everyone is settled up!</p>
            ) : (
              <div className="space-y-5">
                {suggestions.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-medium">{item.from.name}</p>
                      <p className="text-xs text-slate-500">
                        Pays {item.to.name}
                      </p>
                    </div>

                    <p className="font-semibold text-violet-400">
                      {formatMoney(item.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Expense history */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mt-7">
          <h2 className="text-xl font-semibold mb-6">Expense history</h2>

          {expenses.length === 0 ? (
            <p className="text-slate-400">No expenses added yet.</p>
          ) : (
            <div className="space-y-5">
              {expenses.map((expense) => {
                const payer = group.members.find(
                  (member) => member.id === expense.paidBy
                );

                return (
                  <div
                    key={expense._id}
                    className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
                        <Receipt size={19} className="text-violet-400" />
                      </div>

                      <div>
                        <p className="font-medium">{expense.description}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          Paid by {payer?.name || "Unknown"}
                        </p>
                      </div>
                    </div>

                    <p className="font-semibold">
                      {formatMoney(expense.amount)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default GroupDashboard;
