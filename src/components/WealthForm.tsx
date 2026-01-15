"use client";

import { useState, useEffect } from "react";

interface WealthFormProps {
  onSubmit: (netWorth: number, age: number) => void;
}

const STORAGE_KEY_NET_WORTH = "wealth-ranker-net-worth";
const STORAGE_KEY_AGE = "wealth-ranker-age";

export default function WealthForm({ onSubmit }: WealthFormProps) {
  const [netWorth, setNetWorth] = useState("");
  const [age, setAge] = useState("");

  // Load from localStorage on mount
  useEffect(() => {
    const savedNetWorth = localStorage.getItem(STORAGE_KEY_NET_WORTH);
    const savedAge = localStorage.getItem(STORAGE_KEY_AGE);
    if (savedNetWorth) setNetWorth(savedNetWorth);
    if (savedAge) setAge(savedAge);
  }, []);

  // Save to localStorage when values change
  useEffect(() => {
    if (netWorth) localStorage.setItem(STORAGE_KEY_NET_WORTH, netWorth);
  }, [netWorth]);

  useEffect(() => {
    if (age) localStorage.setItem(STORAGE_KEY_AGE, age);
  }, [age]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const worth = parseFloat(netWorth.replace(/[,$]/g, ""));
    const ageNum = parseInt(age, 10);

    if (!isNaN(worth) && !isNaN(ageNum) && ageNum > 0 && ageNum < 120) {
      onSubmit(worth, ageNum);
    }
  };

  const formatCurrency = (value: string) => {
    const num = value.replace(/[^0-9.-]/g, "");
    if (!num) return "";
    const parsed = parseFloat(num);
    if (isNaN(parsed)) return "";
    return parsed.toLocaleString("en-CA");
  };

  const handleNetWorthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9.-]/g, "");
    setNetWorth(raw);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label
          htmlFor="netWorth"
          className="block text-sm font-medium text-gray-300 mb-2"
        >
          Net Worth (CAD)
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            $
          </span>
          <input
            type="text"
            id="netWorth"
            value={formatCurrency(netWorth)}
            onChange={handleNetWorthChange}
            placeholder="500,000"
            className="w-full pl-8 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white text-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Include all assets minus liabilities (home equity, investments, savings, etc.)
        </p>
      </div>

      <div>
        <label
          htmlFor="age"
          className="block text-sm font-medium text-gray-300 mb-2"
        >
          Age
        </label>
        <input
          type="number"
          id="age"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          placeholder="35"
          min="18"
          max="100"
          className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white text-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <button
        type="submit"
        className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
      >
        Calculate My Percentile
      </button>
    </form>
  );
}
