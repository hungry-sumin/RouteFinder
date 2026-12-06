import { useState } from 'react';
import { createPortal } from 'react-dom';
import { MapPin, X } from 'lucide-react';
import {
  DEFAULT_SEOUL_CENTER,
  resolveSafeCoordinates,
} from '../../hooks/useKakaoMap';
import { useSpots } from '../../hooks/useSpots';
import type { ClimbingSpot } from '../../types';
import { KakaoMapView } from '../map/KakaoMapView';

interface SpotPickerModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  onSelect: (result: {
    name: string;
    spotId: string | null;
    latitude: number;
    longitude: number;
  }) => void;
}

export function SpotPickerModal({
  open,
  title,
  onClose,
  onSelect,
}: SpotPickerModalProps) {
  const { spots } = useSpots();
  const [selectedSpot, setSelectedSpot] = useState<ClimbingSpot | null>(null);
  const [pickedCoords, setPickedCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [customPlaceName, setCustomPlaceName] = useState('');

  if (!open) return null;

  const handleConfirmCustomCoords = () => {
    if (!pickedCoords) return;
    onSelect({
      name:
        customPlaceName.trim() ||
        `선택 위치 (${pickedCoords.latitude.toFixed(4)}, ${pickedCoords.longitude.toFixed(4)})`,
      spotId: null,
      latitude: pickedCoords.latitude,
      longitude: pickedCoords.longitude,
    });
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4">
      <div className="rf-panel flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden">
        <div className="rf-panel-header flex shrink-0 items-center justify-between px-5 py-3">
          <span className="text-sm font-bold">{title}</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 hover:bg-white/10"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 space-y-4 overflow-y-auto p-4 sm:p-5">
          <KakaoMapView
            spots={spots}
            selectedSpot={selectedSpot}
            onSelectSpot={(spot) => {
              setSelectedSpot(spot);
              setPickedCoords(
                resolveSafeCoordinates(
                  spot.latitude,
                  spot.longitude,
                  DEFAULT_SEOUL_CENTER,
                ),
              );
            }}
            onMapClick={(coords) => {
              setSelectedSpot(null);
              setPickedCoords(coords);
            }}
            pickedLocation={pickedCoords}
            visible={open}
            heightClassName="h-[260px] min-h-[260px]"
          />

          {pickedCoords && !selectedSpot && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--rf-border)] bg-[var(--rf-surface)] p-3 text-xs">
              <MapPin className="h-4 w-4 text-[var(--rf-secondary)]" />
              <span>
                선택 좌표: {pickedCoords.latitude.toFixed(4)},{' '}
                {pickedCoords.longitude.toFixed(4)}
              </span>
              <input
                type="text"
                value={customPlaceName}
                onChange={(e) => setCustomPlaceName(e.target.value)}
                placeholder="장소 이름 입력 (예: 삼막사 주차장)"
                className="flex-1 rounded-lg border border-[var(--rf-border-subtle)] bg-white px-2.5 py-1 text-xs"
              />
              <button
                type="button"
                onClick={handleConfirmCustomCoords}
                className="rounded-full px-3 py-1 font-bold text-[#1d201d]"
                style={{ backgroundColor: 'var(--rf-accent)' }}
              >
                이 위치 선택
              </button>
            </div>
          )}

          <div>
            <p className="mb-2 text-xs font-bold text-[var(--rf-text-muted)]">
              등록된 암장 목록에서 선택
            </p>
            <ul className="grid max-h-44 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
              {spots.map((spot) => (
                <li key={spot.id}>
                  <button
                    type="button"
                    onClick={() => {
                      const coords = resolveSafeCoordinates(
                        spot.latitude,
                        spot.longitude,
                        DEFAULT_SEOUL_CENTER,
                      );
                      onSelect({
                        name: spot.name,
                        spotId: spot.id,
                        latitude: coords.latitude,
                        longitude: coords.longitude,
                      });
                      onClose();
                    }}
                    className="w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-left text-xs hover:bg-[var(--rf-accent-soft)]"
                  >
                    <p className="font-bold text-[var(--rf-text)]">
                      #{spot.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--rf-text-muted)]">
                      {spot.region} · {spot.address}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
