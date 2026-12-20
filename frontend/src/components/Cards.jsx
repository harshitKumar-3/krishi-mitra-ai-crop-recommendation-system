import React from "react";
import Card from "./card.jsx";
import { useLanguage } from "../context/languageUtils";

const Cards = ({ data }) => {
  const { isHindi } = useLanguage();
  if (!data) return null;

  const cards = [
    {
      title: isHindi ? "मिट्टी का pH" : "pH",
      value: data.ph,
      icon: "🌱",
      bgColor: "bg-green-500",
    },
    {
      title: isHindi ? "चिकनी मिट्टी" : "Clay",
      value: data.clay,
      icon: "🟤",
      bgColor: "bg-yellow-600",
    },
    {
      title: isHindi ? "रेत" : "Sand",
      value: data.sand,
      icon: "🏖",
      bgColor: "bg-orange-500",
    },
    {
      title: isHindi ? "जैविक कार्बन" : "Organic Carbon",
      value: data.soc,
      icon: "🌾",
      bgColor: "bg-red-500",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-6">
      {cards.map((card, index) => (
        <Card
          key={index}
          title={card.title}
          value={card.value}
          icon={card.icon}
          bgColor={card.bgColor}
        />
      ))}
    </div>
  );
};

export default Cards;
