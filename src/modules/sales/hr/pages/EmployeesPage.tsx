"use client";

import { useState } from "react";

// بيانات وهمية (مؤقتة لحين ما يجهز يانال الـ API)
type Employee = {
  id: number;
  name: string;
  department: string;
  salary: number;
  status: "Active" | "On Leave";
};

const mockEmployees: Employee[] = [
  { id: 1, name: "أحمد محمود", department: "تقنية المعلومات", salary: 1200, status: "Active" },
  { id: 2, name: "سارة خالد", department: "الموارد البشرية", salary: 950, status: "Active" },
  { id: 3, name: "عمر يوسف", department: "المبيعات", salary: 1100, status: "On Leave" },
];

export default function EmployeesPage() {
  const [employees] = useState<Employee[]>(mockEmployees);

  return (
    <div dir="rtl" className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">إدارة الموظفين (HR)</h1>
        <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
          + إضافة موظف جديد
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-right border-collapse">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="p-4 font-semibold text-gray-600">الاسم</th>
              <th className="p-4 font-semibold text-gray-600">القسم</th>
              <th className="p-4 font-semibold text-gray-600">الراتب</th>
              <th className="p-4 font-semibold text-gray-600">الحالة</th>
              <th className="p-4 font-semibold text-gray-600">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((emp) => (
              <tr key={emp.id} className="border-b hover:bg-gray-50">
                <td className="p-4 font-medium text-gray-800">{emp.name}</td>
                <td className="p-4 text-gray-600">{emp.department}</td>
                <td className="p-4 text-gray-800 font-bold">${emp.salary}</td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${emp.status === "Active" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}>
                    {emp.status === "Active" ? "على رأس العمل" : "في إجازة"}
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