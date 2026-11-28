"use client";

import { useState } from "react";
// 1. تعريف شكل البيانات
type Lead = {
  id: number;
  name: string;
  company: string;
  phone: string;
  status: "New" | "Contacted" | "Qualified";
};

// 2. بيانات وهمية (عشان نشوف الشكل)
const initialLeads: Lead[] = [
  { id: 1, name: "أحمد محمد", company: "شركة الأمل", phone: "0791234567", status: "New" },
  { id: 2, name: "سارة علي", company: "تك سوليوشنز", phone: "0789876543", status: "Contacted" },
  { id: 3, name: "خالد يوسف", company: "مؤسسة النور", phone: "0775554444", status: "Qualified" },
];

export default function LeadsPage() {
  const [leads] = useState<Lead[]>(initialLeads);
  
  // حالة اللغة (عربي/إنجليزي)
  const [lang, setLang] = useState<"ar" | "en">("ar");

  // دالة لتلوين حالة العميل
  const getStatusColor = (status: string) => {
    if (status === "New") return "bg-blue-100 text-blue-800";
    if (status === "Contacted") return "bg-yellow-100 text-yellow-800";
    if (status === "Qualified") return "bg-green-100 text-green-800";
    return "bg-gray-100";
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-gray-800">إدارة العملاء المحتملين</h1>
      </div>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-right border-collapse">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="p-4 font-semibold text-gray-600">الاسم</th>
              <th className="p-4 font-semibold text-gray-600">الشركة</th>
              <th className="p-4 font-semibold text-gray-600">الهاتف</th>
              <th className="p-4 font-semibold text-gray-600">الحالة</th>
              <th className="p-4 font-semibold text-gray-600">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id} className="border-b hover:bg-gray-50">
                <td className="p-4">{lead.name}</td>
                <td className="p-4">{lead.company}</td>
                <td className="p-4" dir="ltr">{lead.phone}</td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(lead.status)}`}>
                    {lead.status}
                  </span>
                </td>
                <td className="p-4">
                  <button className="text-blue-600 hover:underline">تعديل</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}