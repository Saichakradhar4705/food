import { useState, useEffect } from 'react';

export default function CountdownTimer({ endTime, className = '' }) {
  const [timeLeft, setTimeLeft] = useState(getTimeLeft(endTime));

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getTimeLeft(endTime));
    }, 1000);
    return () => clearInterval(timer);
  }, [endTime]);

  if (timeLeft.expired) {
    return <span className={`text-red-500 font-medium ${className}`}>Ended</span>;
  }

  const urgency = timeLeft.totalMinutes <= 15 ? 'text-red-500' :
                   timeLeft.totalMinutes <= 30 ? 'text-orange-500' :
                   'text-brand-600';

  return (
    <div className={`flex items-center gap-1.5 font-mono text-sm font-semibold ${urgency} ${className}`}>
      <span className="inline-block w-2 h-2 rounded-full bg-current animate-pulse" />
      {timeLeft.hours > 0 && <span>{timeLeft.hours}h</span>}
      <span>{String(timeLeft.minutes).padStart(2, '0')}m</span>
      <span>{String(timeLeft.seconds).padStart(2, '0')}s</span>
    </div>
  );
}

function getTimeLeft(endTimeStr) {
  const now = new Date();
  const [hours, minutes] = endTimeStr.split(':').map(Number);
  const end = new Date();
  end.setHours(hours, minutes, 0, 0);

  // If end time is earlier than now, it might be next day or already past
  if (end < now) {
    // Check if it's within the last hour (just ended)
    const diff = now - end;
    if (diff < 3600000) {
      return { hours: 0, minutes: 0, seconds: 0, totalMinutes: 0, expired: true };
    }
    // Otherwise assume it's for today and it's past
    return { hours: 0, minutes: 0, seconds: 0, totalMinutes: 0, expired: true };
  }

  const diffMs = end - now;
  const totalSeconds = Math.floor(diffMs / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);

  return {
    hours: Math.floor(totalSeconds / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    totalMinutes,
    expired: false,
  };
}
