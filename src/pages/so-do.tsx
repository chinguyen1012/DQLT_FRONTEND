import TransferHouseholdModal from "@/components/household/TransferHouseholdModal";
import HouseholdRelayCascade from "@/components/household/HouseholdRelayCascade";
import { Combobox } from "@/components/ui/Combobox";
import { Button, EmptyState, PageHeader } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import { errorMessage } from "@/lib/format";
import {
  Household,
  MilitiaCard,
  OwnershipHousehold,
  OwnershipTree,
} from "@/lib/types";
import { Home, Shield, UserRound } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const COLORS = [
  "#1f7a45",
  "#0f766e",
  "#2563eb",
  "#7c3aed",
  "#c2410c",
  "#be185d",
];

export default function OwnershipDiagramPage() {
  const { user } = useAuth();
  const isBch = user?.role === "BCH";
  const [tree, setTree] = useState<OwnershipTree | null>(null);
  const [managers, setManagers] = useState<MilitiaCard[]>([]);
  const [error, setError] = useState("");
  const [militiaId, setMilitiaId] = useState("");
  const [householdId, setHouseholdId] = useState("");
  const [memberId, setMemberId] = useState("");
  const [transferring, setTransferring] = useState<Household | null>(null);
  const [relayWidth, setRelayWidth] = useState(356);
  const diagramRef = useRef<HTMLDivElement>(null);
  const skipMemberScroll = useRef(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get<OwnershipTree>("/stats/tree");
      setTree(res.data);
      setError("");
    } catch (err) {
      setError(errorMessage(err, "Không tải được sơ đồ đang nắm"));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!isBch) return;
    api
      .get<MilitiaCard[]>("/users")
      .then((res) => setManagers(res.data))
      .catch(() => {});
  }, [isBch]);

  useEffect(() => {
    const update = () => {
      const available =
        window.innerWidth < 900
          ? Math.min(320, Math.max(280, window.innerWidth - 78))
          : Math.min(426, (window.innerWidth - 430) / 2);
      setRelayWidth(Math.max(280, Math.round(available)));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const militia = useMemo(
    () =>
      tree?.danQuan.find((item) => item._id === militiaId) ||
      tree?.danQuan[0] ||
      null,
    [tree, militiaId],
  );
  const household = useMemo(
    () =>
      militia?.households.find((item) => item._id === householdId) ||
      militia?.households[0] ||
      null,
    [militia, householdId],
  );
  const member =
    household?.members.find((item) => item._id === memberId) ||
    household?.members[0] ||
    null;

  useEffect(() => {
    if (!tree?.danQuan.length) return;
    if (!tree.danQuan.some((item) => item._id === militiaId)) {
      setMilitiaId(tree.danQuan[0]._id);
    }
  }, [tree, militiaId]);

  useEffect(() => {
    if (!militia) return;
    if (!militia.households.some((item) => item._id === householdId)) {
      setHouseholdId(militia.households[0]?._id || "");
    }
  }, [militia, householdId]);

  useEffect(() => {
    if (!household) return;
    if (!household.members.some((item) => item._id === memberId)) {
      setMemberId(household.members[0]?._id || "");
    }
  }, [household, memberId]);

  useEffect(() => {
    if (!householdId) return;
    if (skipMemberScroll.current) {
      skipMemberScroll.current = false;
      return;
    }
    if (window.innerWidth >= 900) return;
    const scroller = diagramRef.current;
    const next = scroller?.querySelector<HTMLElement>(".relay-cascade__next");
    if (!scroller || !next) return;
    scroller.scrollTo({
      left: Math.max(0, next.offsetLeft - 20),
      behavior: "smooth",
    });
  }, [householdId]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sơ đồ đang nắm"
        description={
          isBch
            ? "Chọn dân quân, rồi chọn hộ để mở tiếp danh sách thành viên."
            : "Chọn hộ bạn đang nắm để xem thành viên trong hộ."
        }
      />

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {!tree && !error ? (
        <p className="text-sm text-zinc-500">Đang tải sơ đồ...</p>
      ) : null}

      {tree && tree.danQuan.length === 0 ? (
        <EmptyState
          title="Chưa có dân quân"
          description="Tạo tài khoản dân quân để xem sơ đồ nắm hộ."
        />
      ) : null}

      {tree && militia ? (
        <section className="rounded-2xl bg-white/80 p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.04)] dark:bg-white/[0.03] md:p-5">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            {isBch ? (
              <div className="w-full max-w-sm">
                <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">
                  Chọn dân quân
                </p>
                <Combobox
                  value={militia._id}
                  onChange={setMilitiaId}
                  placeholder="Chọn dân quân"
                  searchable
                  searchPlaceholder="Tìm dân quân"
                  options={tree.danQuan.map((item) => ({
                    value: item._id,
                    label: item.name,
                    hint: `${item.householdCount} hộ · ${item.memberCount} nhân khẩu${item.khuVuc ? ` · ${item.khuVuc}` : ""}${item.active ? "" : " · Đã khóa"}`,
                  }))}
                />
              </div>
            ) : (
              <div>
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
                  {militia.name}
                </p>
                <p className="text-sm text-zinc-500">
                  {militia.householdCount} hộ · {militia.memberCount} nhân khẩu
                </p>
              </div>
            )}

            {household ? (
              <div className="flex flex-wrap gap-2">
                <Link href={`/ho-dan/${household._id}`}>
                  <Button variant="ghost">Xem hộ</Button>
                </Link>
                {isBch ? (
                  <Button
                    variant="soft"
                    onClick={() =>
                      setTransferring({
                        _id: household._id,
                        hoTen: household.hoTen,
                        diaChi: household.diaChi,
                        soDienThoai: "",
                        managedBy: {
                          _id: militia._id,
                          name: militia.name,
                          username: militia.username,
                        },
                        members: [],
                      })
                    }
                  >
                    Chuyển hộ
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>

          <div
            ref={diagramRef}
            className="overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]"
          >
            <HouseholdRelayCascade
              militiaLabel="Hộ dân"
              households={militia.households.map((item, index) =>
                householdAgent(item, index),
              )}
              householdId={household?._id}
              onHouseholdChange={setHouseholdId}
              householdLabel="Thành viên"
              members={(household?.members || []).map((item, index) => ({
                id: item._id,
                name: item.hoTen,
                task: item.quanHe,
                color: COLORS[index % COLORS.length],
                icon:
                  item.quanHe === "Chủ hộ" ? (
                    <Home className="h-4 w-4" />
                  ) : (
                    <UserRound className="h-4 w-4" />
                  ),
              }))}
              memberId={member?._id}
              onMemberChange={setMemberId}
              width={relayWidth}
            />
          </div>
        </section>
      ) : null}

      {member && household && militia ? (
        <section className="rounded-2xl bg-white/90 p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.04)] dark:bg-white/[0.03]">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#146c3a] dark:text-[#86efac]">
            Đang chọn
          </p>
          <h2 className="mt-1 text-xl font-bold">{member.hoTen}</h2>
          <p className="mt-1 text-sm text-zinc-500">
            {member.quanHe} · hộ {household.hoTen} · do {militia.name} nắm
          </p>
        </section>
      ) : null}

      <TransferHouseholdModal
        open={Boolean(transferring)}
        household={transferring}
        managers={managers}
        onClose={() => setTransferring(null)}
        onSaved={load}
      />
    </div>
  );
}

function householdAgent(item: OwnershipHousehold, index: number) {
  return {
    id: item._id,
    name: item.hoTen,
    task: `${item.khuPho || "Chưa ghi khu phố"} · ${item.members.length} người`,
    color: COLORS[index % COLORS.length],
    icon: <Shield className="h-4 w-4" />,
  };
}
