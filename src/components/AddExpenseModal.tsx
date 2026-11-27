import React, { useState } from 'react';
import { X } from 'lucide-react';
import { PaymentMethod, RawExpenseRow } from '../types/expense';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (row: RawExpenseRow) => void;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  isOpen,
  onClose,
  onAdd,
}) => {
  const [timestamp, setTimestamp] = useState('2026-11-27 14:30');
  const [merchant, setMerchant] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Debit Card');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const applyPreset = (preset: 'uncategorised' | 'refund' | 'boundary') => {
    setError(null);
    if (preset === 'uncategorised') {
      setTimestamp('2026-11-27 15:10');
      setMerchant('LOCAL VENDOR #7731');
      setDescription('Unmapped merchant charge');
      setAmount('29.50');
      setPaymentMethod('Debit Card');
    } else if (preset === 'refund') {
      setTimestamp('2026-11-27 16:05');
      setMerchant('Harbor Bistro');
      setDescription('Overcharge refund adjustment');
      setAmount('-35.00');
      setPaymentMethod('Credit Card');
    } else {
      setTimestamp('2026-11-30 23:57');
      setMerchant('FreshMart Supermarket');
      setDescription('Month-end boundary purchase');
      setAmount('64.20');
      setPaymentMethod('Debit Card');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchant.trim()) {
      setError('Merchant name is required.');
      return;
    }
    const parsedAmount = Number(amount);
    if (!amount.trim() || Number.isNaN(parsedAmount) || parsedAmount === 0) {
      setError('Enter a non-zero numeric amount (negative for refunds).');
      return;
    }
    onAdd({
      id: `exp-${Date.now()}`,
      timestamp: timestamp.trim() || '2026-11-27 12:00',
      merchant: merchant.trim(),
      description: description.trim() || 'Manual entry',
      amount: Math.round(parsedAmount * 100) / 100,
      paymentMethod,
    });
    setMerchant('');
    setDescription('');
    setAmount('');
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add Expense or Refund"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Log Expense or Refund Entry
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Python categorisation rules run automatically on merchant & description.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500">Test Case Presets:</span>
            <button
              type="button"
              onClick={() => applyPreset('uncategorised')}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
            >
              Uncategorised Expense
            </button>
            <button
              type="button"
              onClick={() => applyPreset('refund')}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
            >
              Refund Entry
            </button>
            <button
              type="button"
              onClick={() => applyPreset('boundary')}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
            >
              Month-End Boundary
            </button>
          </div>

          {error ? (
            <div className="px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded">
              {error}
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="exp-ts"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Timestamp (YYYY-MM-DD HH:mm)
              </label>
              <input
                id="exp-ts"
                type="text"
                value={timestamp}
                onChange={(e) => setTimestamp(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm font-mono text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
              />
            </div>

            <div>
              <label
                htmlFor="exp-amt"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Amount ($ · negative for refund)
              </label>
              <input
                id="exp-amt"
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="45.00 or -20.00"
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm font-mono text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="exp-merchant"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Merchant Name
              </label>
              <input
                id="exp-merchant"
                type="text"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder="e.g., FreshMart Supermarket"
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
              />
            </div>

            <div>
              <label
                htmlFor="exp-method"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Payment Method
              </label>
              <select
                id="exp-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 bg-white focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
              >
                <option value="Debit Card">Debit Card</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="UPI / Instant">UPI / Instant</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="exp-desc"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Description / Memo
            </label>
            <input
              id="exp-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional purchase memo"
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#1B4973] rounded-md hover:bg-[#153a5c] cursor-pointer"
            >
              Add Transaction
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
