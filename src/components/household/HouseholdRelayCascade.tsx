import AgentRelay, { type RelayAgent } from '@/components/reactbits/AgentRelay';
import { useEffect, useState } from 'react';

const ITEM_H = 56;
const GAP = 12;
const STEP = ITEM_H + GAP;
const SOURCE = 58;

export default function HouseholdRelayCascade({
  militiaLabel,
  households,
  householdId,
  onHouseholdChange,
  householdLabel,
  members,
  memberId,
  onMemberChange,
  width,
}: {
  militiaLabel: string;
  households: RelayAgent[];
  householdId?: string;
  onHouseholdChange: (id: string) => void;
  householdLabel: string;
  members: RelayAgent[];
  memberId?: string;
  onMemberChange: (id: string) => void;
  width: number;
}) {
  const [stacked, setStacked] = useState(false);
  const houseIndex = Math.max(
    0,
    households.findIndex((item) => item.id === householdId),
  );
  const houseY = itemCenter(houseIndex, households.length);
  const memberHubY = relayHeight(members.length) / 2;
  const offset = stacked ? 0 : Math.max(0, houseY - memberHubY);
  const joinHeight = Math.max(relayHeight(households.length), offset + relayHeight(members.length));
  const joinEnd = offset + memberHubY;

  useEffect(() => {
    const update = () => setStacked(window.innerWidth < 900);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  if (!households.length) {
    return <p className="text-sm text-zinc-500">Dân quân này chưa nắm hộ nào.</p>;
  }

  return (
    <div className={`relay-cascade ${stacked ? 'relay-cascade--stack' : ''}`}>
      <AgentRelay
        label={militiaLabel}
        width={width}
        spacing={12}
        duration={720}
        showTasks
        colored
        value={householdId}
        onChange={onHouseholdChange}
        agents={households}
      />

      {members.length ? (
        <>
          {stacked ? (
            <div className="relay-cascade__join" aria-hidden="true">
              <span />
            </div>
          ) : (
            <svg
              className="relay-cascade__join-svg"
              viewBox={`0 0 36 ${joinHeight}`}
              width="36"
              height={joinHeight}
              aria-hidden="true"
              fill="none"
            >
              <path
                d={`M0 ${houseY} C14 ${houseY} 22 ${joinEnd} 36 ${joinEnd}`}
                stroke="#1f7a45"
                strokeOpacity=".82"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          )}
          <div className="relay-cascade__next" style={{ marginTop: offset }}>
            <AgentRelay
              label={householdLabel}
              width={width}
              spacing={12}
              duration={720}
              showTasks
              colored
              value={memberId}
              onChange={onMemberChange}
              agents={members}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}

function listHeight(count: number) {
  if (count <= 0) return 0;
  return count * STEP - GAP;
}

function relayHeight(count: number) {
  return Math.max(listHeight(count), SOURCE);
}

function itemCenter(index: number, count: number) {
  const list = listHeight(count);
  const height = Math.max(list, SOURCE);
  const listTop = (height - list) / 2;
  return listTop + index * STEP + ITEM_H / 2;
}
