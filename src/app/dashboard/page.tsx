export default function DashboardPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-8">لوحة التحكم (Dashboard)</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-sm border-t-4 border-blue-500">
          <h3 className="text-gray-500 text-sm font-medium mb-2">إجمالي العملاء المحتملين</h3>
          <p className="text-3xl font-bold text-gray-800">24</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border-t-4 border-green-500">
          <h3 className="text-gray-500 text-sm font-medium mb-2">الفرص البيعية (Pipeline)</h3>
          <p className="text-3xl font-bold text-gray-800">12</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border-t-4 border-purple-500">
          <h3 className="text-gray-500 text-sm font-medium mb-2">عروض أسعار نشطة</h3>
          <p className="text-3xl font-bold text-gray-800">8</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h2 className="text-xl font-bold text-gray-800 mb-4">توقعات المبيعات (Sales Forecast)</h2>
        <div className="h-64 bg-gray-50 rounded border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400">
          (هنا سيتم وضع الرسم البياني لاحقاً)
        </div>
      </div>
    </div>
  );
}