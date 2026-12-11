"use client";

import { useState } from "react";

type Applicant = {
  id: number;
  name: string;
  jobTitle: string;
  appliedDate: string;
  aiScore: number; // تقييم الوكيل الذكي
  status: "Pending" | "Interview" | "Hired" | "Rejected";
};

const mockApplicants: Applicant[] = [
  { id: 1, name: "يوسف أحمد", jobTitle: "مطور واجهات (Frontend)", appliedDate: "2026-12-01", aiScore: 92, status: "Interview" },
  { id: 2, name: "لينا محمد", jobTitle: "مهندس بيانات (Data Engineer)", appliedDate: "2026-12-05", aiScore: 85, status: "Pending" },
  { id: 3, name: "عمر خالد", jobTitle: "مطور واجهات (Frontend)", appliedDate: "2026-11-20", aiScore: 45, status: "Rejected" },
];

export default function RecruitmentPage() {
  const [applicants] = useState<Applicant[]>(mockApplicants);

  const getStatusColor = (status: string) => {
    if (status === "Hired") return "bg-green-100 text-green-800";
    if (status === "Interview") return "bg-blue-100 text-blue-800";
    if (status === "Pending") return "bg-yellow-100 text-yellow-800";
    if (status === "Rejected") return "bg-red-100 text-red-800";
    return "bg-gray-100";
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div dir="rtl" className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">إدارة التوظيف (HR)</h1>
        <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
          + إضافة وظيفة جديدة
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-right border-collapse">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="p-4 font-semibold text-gray-600">اسم المتقدم</th>
              <th className="p-4 font-semibold text-gray-600">الوظيفة</th>
              <th className="p-4 font-semibold text-gray-600">تاريخ التقديم</th>
              <th className="p-4 font-semibold text-gray-600">تقييم الذكاء الاصطناعي</th>
              <th className="p-4 font-semibold text-gray-600">الحالة</th>
              <th className="p-4 font-semibold text-gray-600">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {applicants.map((app) => (
              <tr key={app.id} className="border-b hover:bg-gray-50">
                <td className="p-4 font-medium text-gray-800">{app.name}</td>
                <td className="p-4 text-gray-600">{app.jobTitle}</td>
                <td className="p-4 text-gray-600" dir="ltr">{app.appliedDate}</td>
                <td className={`p-4 font-bold ${getScoreColor(app.aiScore)}`}>
                  {app.aiScore}% 🤖
                </td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(app.status)}`}>
                    {app.status === "Hired" ? "تم التعيين" : 
                     app.status === "Interview" ? "مقابلة" : 
                     app.status === "Pending" ? "قيد المراجعة" : "مرفوض"}
                  </span>
                </td>
                <td className="p-4 flex gap-2">
                  <button className="text-blue-600 hover:underline">عرض السيرة الذاتية</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}