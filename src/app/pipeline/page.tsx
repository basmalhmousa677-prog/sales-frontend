"use client";

import { useState } from "react";

type PipelineStage = "New" | "Contacted" | "Qualified" | "Closed";

const initialDeals = [
  { id: 1, title: "نظام إدارة مطاعم", client: "مطعم السلام", value: 5000, stage: "New" as PipelineStage },
  { id: 2, title: "تطبيق توصيل", client: "شركة التوصيل السريع", value: 12000, stage: "Contacted" as PipelineStage },
  { id: 3, title: "موقع شركة", client: "مؤسسة البناء الحديث", value: 3000, stage: "Qualified" as PipelineStage },
  { id: 4, title: "نظام ERP", client: "شركة الأمل", value: 25000, stage: "Closed" as PipelineStage },
];

const stages: PipelineStage[] = ["New", "Contacted", "Qualified", "Closed"];

export default function PipelinePage() {
  const [deals, setDeals] = useState(initialDeals);

  const moveDeal = (id: number, newStage: PipelineStage) => {
    setDeals(deals.map(deal => deal.id === id ? { ...deal, stage: newStage } : deal));
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-8">لوحة المبيعات (Pipeline)</h1>
      
      <div className="flex gap-4 overflow-x-auto pb-4">
        {stages.map(stage => (
          <div key={stage} className="bg-gray-100 p-4 rounded-lg min-w-[250px] flex-1">
            <h2 className="font-bold text-gray-700 mb-4 flex justify-between">
              {stage}
              <span className="bg-gray-300 text-gray-800 px-2 rounded-full text-sm">
                {deals.filter(d => d.stage === stage).length}
              </span>
            </h2>
            
            <div className="space-y-3">
              {deals.filter(deal => deal.stage === stage).map(deal => (
                <div key={deal.id} className="bg-white p-4 rounded shadow-sm border border-gray-200">
                  <h3 className="font-bold text-gray-800">{deal.title}</h3>
                  <p className="text-sm text-gray-500 mb-2">{deal.client}</p>
                  <p className="text-blue-600 font-bold mb-3">${deal.value}</p>
                  
                  <div className="flex gap-2 text-xs">
                    {stage !== "New" && (
                      <button onClick={() => moveDeal(deal.id, stages[stages.indexOf(stage) - 1])} className="text-gray-500 hover:underline">
                        ← رجوع
                      </button>
                    )}
                    {stage !== "Closed" && (
                      <button onClick={() => moveDeal(deal.id, stages[stages.indexOf(stage) + 1])} className="text-blue-600 hover:underline ml-auto">
                        تقدم →
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}