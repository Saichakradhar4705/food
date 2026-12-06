import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  HYDERABAD_AREAS,
  calculateDistanceKm,
  resolveAreaNameFromCoords
} from '../lib/location';

const LocationContext = createContext(null);
const STORAGE_KEY = 'foodrescue_customer_location';

export function LocationProvider({ children }) {
  const [location, setLocation] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [radiusKm, setRadiusKm] = useState(() => {
    try {
      const saved = localStorage.getItem('foodrescue_radius_km');
      return saved ? Number(saved) : 5;
    } catch {
      return 5;
    }
  });

  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [locationError, setLocationError] = useState('');

  useEffect(() => {
    try {
      if (location) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(location));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (err) {
      console.warn('Failed to persist customer location:', err);
    }
  }, [location]);

  useEffect(() => {
    try {
      localStorage.setItem('foodrescue_radius_km', String(radiusKm));
    } catch {
      // ignore storage failure
    }
  }, [radiusKm]);

  const selectHyderabadArea = useCallback((areaObj) => {
    if (!areaObj) return;
    setLocationError('');
    setLocation({
      area: areaObj.name,
      city: 'Hyderabad',
      latitude: areaObj.lat,
      longitude: areaObj.lng,
      source: 'area',
      nearHyderabad: true,
      updatedAt: new Date().toISOString(),
    });
    setIsLocationModalOpen(false);
  }, []);

  const detectCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser. Please pick your Hyderabad area below.');
      return;
    }

    setDetecting(true);
    setLocationError('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const resolved = await resolveAreaNameFromCoords(lat, lng);

        setLocation({
          area: resolved.area,
          city: resolved.city,
          latitude: lat,
          longitude: lng,
          source: 'gps',
          nearHyderabad: resolved.nearHyderabad,
          nearestHyderabadArea: resolved.nearestHyderabadArea,
          updatedAt: new Date().toISOString(),
        });
        setDetecting(false);
        setIsLocationModalOpen(false);
      },
      (err) => {
        let msg = 'Could not access your GPS location. Please pick your area manually below.';
        if (err.code === 1) {
          msg = 'Location permission denied. Allow location access in your browser or choose your Hyderabad area below.';
        } else if (err.code === 2) {
          msg = 'Location unavailable right now. Please select your Hyderabad area below.';
        } else if (err.code === 3) {
          msg = 'Location request timed out. Please try again or pick your Hyderabad area below.';
        }
        setLocationError(msg);
        setDetecting(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  const clearLocation = useCallback(() => {
    setLocation(null);
    setLocationError('');
  }, []);

  const getDistanceTo = useCallback(
    (targetLat, targetLng) => {
      if (!location) return null;
      return calculateDistanceKm(location.latitude, location.longitude, targetLat, targetLng);
    },
    [location]
  );

  const isWithinRadius = useCallback(
    (targetLat, targetLng, targetLocality) => {
      if (!location) return false;
      const d = getDistanceTo(targetLat, targetLng);
      if (d !== null) {
        return d <= radiusKm;
      }
      if (targetLocality && location.area) {
        return targetLocality.toLowerCase() === location.area.toLowerCase();
      }
      return false;
    },
    [location, radiusKm, getDistanceTo]
  );

  return (
    <LocationContext.Provider
      value={{
        location,
        radiusKm,
        setRadiusKm,
        isLocationModalOpen,
        setIsLocationModalOpen,
        detecting,
        locationError,
        setLocationError,
        detectCurrentLocation,
        selectHyderabadArea,
        clearLocation,
        getDistanceTo,
        isWithinRadius,
        areas: HYDERABAD_AREAS,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationContext() {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocationContext must be used within a LocationProvider');
  }
  return ctx;
}
