"use client";

import { useState } from "react";

type LeaveRequest = {
  id: number;
  employeeName: string;
  leaveType: "Annual" | "Sick" | "Unpaid";
  startDate: string;
  endDate: string;
  status: "Pending" | "Approved" | "Rejected";
};

const mockLeaves: LeaveRequest[] = [
  { id: 1, employeeName: "أحمد محمود", leaveType: "Annual", startDate: "2026-12-10", endDate: "2026-12-15", status: "Approved" },
  { id: 2, employeeName: "سارة خالد", leaveType: "Sick", startDate: "2026-12-08", endDate: "2026-12-09", status: "Pending" },
  { id: 3, employeeName: "عمر يوسف", leaveType: "Unpaid", startDate: "2026-12-20", endDate: "2026-12-25", status: "Rejected" },
];

export default function LeavesPage() {
  const [leaves] = useState<LeaveRequest[]>(mockLeaves);

  const getStatusColor = (status: string) => {
    if (status === "Approved") return "bg-green-100 text-green-800";
    if (status === "Pending") return "bg-yellow-100 text-yellow-800";
    if (status === "Rejected") return "bg-red-100 text-red-800";
    return "bg-gray-100";
  };

  const getTypeLabel = (type: string) => {
    if (type === "Annual") return "سنوية";
    if (type === "Sick") return "مرضية";
    if (type === "Unpaid") return "بدون راتب";
    return type;
  };

  return (
    <div dir="rtl" className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">إدارة الإجازات (HR)</h1>
        <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
          + طلب إجازة جديد
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-right border-collapse">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="p-4 font-semibold text-gray-600">اسم الموظف</th>
              <th className="p-4 font-semibold text-gray-600">نوع الإجازة</th>
              <th className="p-4 font-semibold text-gray-600">من تاريخ</th>
              <th className="p-4 font-semibold text-gray-600">إلى تاريخ</th>
              <th className="p-4 font-semibold text-gray-600">الحالة</th>
              <th className="p-4 font-semibold text-gray-600">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {leaves.map((leave) => (
              <tr key={leave.id} className="border-b hover:bg-gray-50">
                <td className="p-4 font-medium text-gray-800">{leave.employeeName}</td>
                <td className="p-4 text-gray-600">{getTypeLabel(leave.leaveType)}</td>
                <td className="p-4 text-gray-600" dir="ltr">{leave.startDate}</td>
                <td className="p-4 text-gray-600" dir="ltr">{leave.endDate}</td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(leave.status)}`}>
                    {leave.status === "Approved" ? "مقبولة" : leave.status === "Pending" ? "قيد الانتظار" : "مرفوضة"}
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