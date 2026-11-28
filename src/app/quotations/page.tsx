"use client";

import { useState } from "react";

type Quotation = {
  id: string;
  client: string;
  date: string;
  amount: number;
  status: "Draft" | "Sent" | "Accepted" | "Rejected";
};

const initialQuotations: Quotation[] = [
  { id: "QT-001", client: "شركة الأمل", date: "2026-11-10", amount: 5000, status: "Sent" },
  { id: "QT-002", client: "مؤسسة النور", date: "2026-11-12", amount: 12500, status: "Accepted" },
  { id: "QT-003", client: "تك سوليوشنز", date: "2026-11-14", amount: 3200, status: "Draft" },
];

export default function QuotationsPage() {
  const [quotations, setQuotations] = useState(initialQuotations);
  
  // 1. حالة فتح/إغلاق النافذة المنبثقة
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // 2. حالة البيانات الجديدة اللي رح ندخلها
  const [newClient, setNewClient] = useState("");
  const [newAmount, setNewAmount] = useState("");

  // دالة إضافة عرض سعر جديد
  const handleAddQuotation = (e: React.FormEvent) => {
    e.preventDefault(); // منع تحديث الصفحة
    
    if (!newClient || !newAmount) return; // تأكد إنه في بيانات

    const newQ: Quotation = {
      id: `QT-00${quotations.length + 1}`, // توليد رقم عرض جديد
      client: newClient,
      date: new Date().toISOString().split('T')[0], // تاريخ اليوم
      amount: Number(newAmount),
      status: "Draft", // الحالة الافتراضية
    };

    setQuotations([newQ, ...quotations]); // إضافة العرض للقائمة فوق
    setIsModalOpen(false); // سكر النافذة
    setNewClient(""); // تفريغ الحقول
    setNewAmount("");
  };

  const getStatusColor = (status: string) => {
    if (status === "Draft") return "bg-gray-200 text-gray-800";
    if (status === "Sent") return "bg-blue-100 text-blue-800";
    if (status === "Accepted") return "bg-green-100 text-green-800";
    if (status === "Rejected") return "bg-red-100 text-red-800";
    return "bg-gray-100";
  };

  return (
    <div className="relative">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-gray-800">عروض الأسعار (Quotations)</h1>
        {/* زر فتح النافذة */}
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition shadow-sm"
        >
          + عرض سعر جديد
        </button>
      </div>

      {/* الجدول */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-right border-collapse">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="p-4 font-semibold text-gray-600">رقم العرض</th>
              <th className="p-4 font-semibold text-gray-600">العميل</th>
              <th className="p-4 font-semibold text-gray-600">التاريخ</th>
              <th className="p-4 font-semibold text-gray-600">المبلغ</th>
              <th className="p-4 font-semibold text-gray-600">الحالة</th>
              <th className="p-4 font-semibold text-gray-600">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {quotations.map((q) => (
              <tr key={q.id} className="border-b hover:bg-gray-50">
                <td className="p-4 font-medium text-gray-800">{q.id}</td>
                <td className="p-4">{q.client}</td>
                <td className="p-4" dir="ltr">{q.date}</td>
                <td className="p-4 font-bold text-gray-800">${q.amount}</td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(q.status)}`}>
                    {q.status}
                  </span>
                </td>
                <td className="p-4 flex gap-3">
                  <button className="text-blue-600 hover:underline">عرض</button>
                  <button className="text-green-600 hover:underline">تحويل لفاتورة</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* النافذة المنبثقة (Modal) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">إضافة عرض سعر جديد</h2>
            
            <form onSubmit={handleAddQuotation}>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">اسم العميل</label>
                <input 
                  type="text" 
                  value={newClient}
                  onChange={(e) => setNewClient(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                  placeholder="مثال: شركة الفجر"
                  required
                />
              </div>

              <div className="mb-6">
                <label className="block text-gray-700 mb-2">المبلغ ($)</label>
                <input 
                  type="number" 
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                  placeholder="مثال: 5000"
                  required
                />
              </div>

              <div className="flex justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded transition"
                >
                  إلغاء
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
                >
                  حفظ العرض
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}