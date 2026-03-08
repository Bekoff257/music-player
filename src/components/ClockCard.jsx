// src/components/ClockCard.jsx

import { useState, useEffect } from "react";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export default function ClockCard() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = now.getHours().toString().padStart(2, "0");
  const minutes = now.getMinutes().toString().padStart(2, "0");
  const seconds = now.getSeconds().toString().padStart(2, "0");
  const day = DAYS[now.getDay()];
  const date = `${MONTHS[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  const ampm = now.getHours() >= 12 ? "PM" : "AM";

  return (
    <div className="glass clock-card">
      <div className="clock-time">
        {hours}:{minutes}
        <span style={{ fontSize: "1.2rem"}}>:{seconds}</span>
        <span style={{ fontSize: "1rem", marginLeft: 6, fontWeight: 400 }}>{ampm}</span>
      </div>
      <div className="clock-day">{day}</div>
      <div className="clock-date">{date}</div>
    </div>
  );
}
