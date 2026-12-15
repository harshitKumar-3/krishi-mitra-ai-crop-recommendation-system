import React from "react";

function Cards({ data, title, value, icon, bgColor }) {
  if (!data && title) {
    return (
      <div className={`p-4 rounded-lg shadow-md text-white ${bgColor || "bg-green-600"}`}>
        <div className="text-2xl mb-1">{icon}</div>
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-xl font-bold">{value}</p>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="border p-4 rounded-lg shadow-md mb-4 bg-white">
      <h3 className="text-xl font-semibold mb-2">{data.name}</h3>
      <p><b>Reason:</b> {data.reason}</p>
      <p><b>Duration:</b> {data["estimate time"] ?? data.estimate_time}</p>
      <p><b>Water Needs:</b> {data["water requirements"] ?? data.water_requirements}</p>
      <p><b>Expected Yield:</b> {data["expected yield range"] ?? data.expected_yield_range}</p>
      <p><b>Sustainability:</b> {data["sustainability note"] ?? data.sustainability_note}</p>
    </div>
  );
}

export default Cards;
