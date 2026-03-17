import React from 'react';

const SummaryCard = ({ title, value, color = "blue" }) => {
    const colorClasses = {
        blue: "bg-blue-50 border-blue-200 text-blue-700",
        green: "bg-green-50 border-green-200 text-green-700",
        red: "bg-red-50 border-red-200 text-red-700",
        yellow: "bg-yellow-50 border-yellow-200 text-yellow-700",
        purple: "bg-purple-50 border-purple-200 text-purple-700"
    };

    const selectedColor = colorClasses[color] || colorClasses.blue;

    return (
        <div className={`p-6 rounded-xl border ${selectedColor} shadow-sm`}>
            <h3 className="text-sm font-medium uppercase tracking-wider opacity-80">{title}</h3>
            <p className="text-3xl font-bold mt-2">{value}</p>
        </div>
    );
};

export default SummaryCard;
