import BirthDatePicker from "@/components/household/BirthDatePicker";
import HouseholdForm from "@/components/household/HouseholdForm";
import TransferHouseholdModal from "@/components/household/TransferHouseholdModal";
import PaperNoteSend from "@/components/household/PaperNoteSend";
import { Combobox } from "@/components/ui/Combobox";
import {
  Alert,
  Button,
  EmptyState,
  Field,
  Modal,
  inputClass,
} from "@/components/ui";
import { openGoogleMaps } from "@/lib/maps";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import { errorMessage, formatDate } from "@/lib/format";
import {
  Household,
  Member,
  MilitiaCard,
  QUAN_HE,
  birthCaption,
  birthYearOf,
  formatBirthDate,
  householdPlace,
  isBirthDate,
  managerOf,
  matchKhuPho,
  peopleCount,
} from "@/lib/types";
import {
  ArrowLeft,
  CalendarDays,
  Home,
  MapPin,
  Pencil,
  Phone,
  Shield,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, ReactNode, useCallback, useEffect, useState } from "react";

const emptyMember = {
  hoTen: "",
  ngaySinh: "",
  quanHe: "Con",
  soDienThoai: "",
};

export default function HoDanDetailPage() {
  const { user } = useAuth();
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : "";
  const [household, setHousehold] = useState<Household | null>(null);
  const [managers, setManagers] = useState<MilitiaCard[]>([]);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [memberForm, setMemberForm] = useState(emptyMember);
  const [memberError, setMemberError] = useState("");
  const [removingMember, setRemovingMember] = useState<Member | null>(null);
  const [removingHouse, setRemovingHouse] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");
  const [noteSent, setNoteSent] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get<Household>(`/households/${id}`);
      setHousehold(res.data);
      setNote(res.data.ghiChu || "");
      setNoteSent(Boolean(res.data.ghiChu));
      setError("");
    } catch (err) {
      setError(errorMessage(err, "Không tải được hộ dân"));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (user?.role !== "BCH") return;
    api
      .get<MilitiaCard[]>("/users")
      .then((res) => setManagers(res.data))
      .catch(() => {});
  }, [user]);

  const openMember = (member?: Member) => {
    setEditingMember(member || null);
    setMemberForm(
      member
        ? {
            hoTen: member.hoTen,
            ngaySinh: isBirthDate(member.ngaySinh) ? member.ngaySinh || "" : "",
            quanHe: member.quanHe,
            soDienThoai: member.soDienThoai || "",
          }
        : emptyMember,
    );
    setMemberError("");
    setMemberOpen(true);
  };

  const saveMember = async (event: FormEvent) => {
    event.preventDefault();
    if (!memberForm.hoTen.trim()) {
      setMemberError("Nhập họ tên thành viên");
      return;
    }
    if (!isBirthDate(memberForm.ngaySinh)) {
      setMemberError("Nhập hoặc chọn ngày tháng năm sinh");
      return;
    }
    const payload = {
      hoTen: memberForm.hoTen.trim(),
      ngaySinh: memberForm.ngaySinh,
      namSinh: Number(memberForm.ngaySinh.slice(0, 4)),
      quanHe: memberForm.quanHe,
      soDienThoai: memberForm.soDienThoai.trim(),
    };
    try {
      setSaving(true);
      setMemberError("");
      if (editingMember) {
        await api.put(
          `/households/${id}/members/${editingMember._id}`,
          payload,
        );
      } else {
        await api.post(`/households/${id}/members`, payload);
      }
      setMemberOpen(false);
      load();
    } catch (err) {
      setMemberError(errorMessage(err, "Không lưu được thành viên"));
    } finally {
      setSaving(false);
    }
  };

  const deleteMember = async () => {
    if (!removingMember) return;
    try {
      setSaving(true);
      await api.delete(`/households/${id}/members/${removingMember._id}`);
      setRemovingMember(null);
      load();
    } catch (err) {
      setMemberError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteHouse = async () => {
    try {
      setSaving(true);
      await api.delete(`/households/${id}`);
      router.push("/ho-dan");
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  const manager = household ? managerOf(household.managedBy) : null;
  const pinned = Boolean(
    household &&
    typeof household.lat === "number" &&
    typeof household.lng === "number",
  );
  const khuPho = household
    ? matchKhuPho(household.khuPho) || household.khuPho || "Chưa ghi khu phố"
    : "";
  const members = household?.members || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#146c3a] dark:text-[#86efac]">
          Hồ sơ hộ dân
        </p>
        {household ? (
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button variant="ghost" onClick={() => router.push("/ho-dan")}>
              <ArrowLeft className="h-4 w-4" />
              Danh sách
            </Button>
            <Button variant="soft" onClick={() => setEditOpen(true)}>
              Sửa hộ
            </Button>
            {user?.role === "BCH" ? (
              <Button variant="ghost" onClick={() => setTransferOpen(true)}>
                Chuyển hộ
              </Button>
            ) : null}
            <Button variant="danger" onClick={() => setRemovingHouse(true)}>
              Xóa hộ
            </Button>
          </div>
        ) : null}
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {!household && !error ? (
        <p className="text-sm text-zinc-500">Đang tải...</p>
      ) : null}

      {household ? (
        <>
          <section className="rounded-2xl bg-white/90 p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.04)] dark:bg-white/[0.03] md:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#146c3a] text-base font-bold text-white">
                  {initials(household.hoTen)}
                </span>
                <div className="min-w-0">
                  <h1 className="truncate text-2xl font-bold tracking-tight">
                    {household.hoTen}
                  </h1>
                  <p className="mt-1 text-sm text-zinc-500">
                    Chủ hộ · {birthCaption(household)} ·{" "}
                    {peopleCount(household)} nhân khẩu
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Chip>{peopleCount(household)} nhân khẩu</Chip>
                    <Chip>{members.length} thành viên</Chip>
                    <Chip tone={pinned ? "ok" : "muted"}>
                      {pinned ? "Đã ghim vị trí" : "Chưa ghim vị trí"}
                    </Chip>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                {household.soDienThoai ? (
                  <a
                    href={`tel:${household.soDienThoai}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e7f6ec] px-3 py-2.5 text-sm font-semibold text-[#146c3a] dark:bg-[#22c55e]/15 dark:text-[#86efac]"
                  >
                    <Phone className="h-4 w-4" />
                    Gọi
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() =>
                    openGoogleMaps({
                      lat: household.lat,
                      lng: household.lng,
                      address: householdPlace(household),
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-100 px-3 py-2.5 text-sm font-semibold text-zinc-700 dark:bg-white/10 dark:text-zinc-100"
                >
                  <MapPin className="h-4 w-4" />
                  Bản đồ
                </button>
              </div>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            <div className="space-y-4">
              <section className="rounded-2xl bg-white/90 p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.04)] dark:bg-white/[0.03] md:p-5">
                <h2 className="text-[15px] font-semibold tracking-tight">
                  Thông tin hộ
                </h2>
                <dl className="mt-3 divide-y divide-zinc-100 dark:divide-white/10">
                  <InfoRow icon={Home} label="Khu phố" value={khuPho} />
                  <InfoRow
                    icon={MapPin}
                    label="Địa chỉ"
                    value={
                      <button
                        type="button"
                        className="text-left text-[#146c3a] hover:underline"
                        onClick={() =>
                          openGoogleMaps({
                            lat: household.lat,
                            lng: household.lng,
                            address: householdPlace(household),
                          })
                        }
                      >
                        {household.diaChi}
                      </button>
                    }
                  />
                  <InfoRow
                    icon={Phone}
                    label="Số điện thoại"
                    value={
                      household.soDienThoai ? (
                        <a
                          href={`tel:${household.soDienThoai}`}
                          className="hover:underline"
                        >
                          {household.soDienThoai}
                        </a>
                      ) : (
                        "Chưa có SĐT"
                      )
                    }
                  />
                  <InfoRow
                    icon={Shield}
                    label="Dân quân phụ trách"
                    value={
                      manager ? (
                        user?.role === "BCH" ? (
                          <Link
                            href={`/dan-quan/${manager._id}`}
                            className="text-[#146c3a] hover:underline"
                          >
                            {manager.name}
                          </Link>
                        ) : (
                          manager.name
                        )
                      ) : (
                        "—"
                      )
                    }
                  />
                  <InfoRow
                    icon={UserRound}
                    label="Ngày sinh chủ hộ"
                    value={formatBirthDate(household) || "—"}
                  />
                  <InfoRow
                    icon={CalendarDays}
                    label="Ngày tạo"
                    value={formatDate(household.createdAt) || "—"}
                  />
                </dl>
              </section>

              <section className="rounded-2xl bg-white/90 p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.04)] dark:bg-white/[0.03] md:p-5">
                <div className="mb-3">
                  <h2 className="text-[15px] font-semibold tracking-tight">
                    Ghi chú
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Ghi chú nội bộ của hộ, lưu ngay khi gửi.
                  </p>
                </div>
                <PaperNoteSend
                  value={note}
                  onChange={setNote}
                  sent={noteSent}
                  onSent={setNoteSent}
                  savedHint="Ghi chú đã được lưu vào hồ sơ hộ."
                  onCommit={async (nextNote) => {
                    await api.put(`/households/${household._id}`, {
                      ghiChu: nextNote,
                    });
                    await load();
                  }}
                />
              </section>
            </div>

            <section className="rounded-2xl bg-white/90 p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.04)] dark:bg-white/[0.03] md:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-tight">
                    Người trong hộ
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Chủ hộ và {members.length} thành viên ·{" "}
                    {peopleCount(household)} nhân khẩu
                  </p>
                </div>
                <Button onClick={() => openMember()}>Thêm thành viên</Button>
              </div>

              <div className="overflow-hidden rounded-2xl ring-1 ring-black/5 dark:ring-white/10">
                <PersonRow
                  name={household.hoTen}
                  role="Chủ hộ"
                  birth={formatBirthDate(household)}
                  fullDate={isBirthDate(household.ngaySinh)}
                  phone={household.soDienThoai}
                  highlight
                />
                {members.map((member) => (
                  <PersonRow
                    key={member._id}
                    name={member.hoTen}
                    role={member.quanHe}
                    birth={formatBirthDate(member)}
                    fullDate={isBirthDate(member.ngaySinh)}
                    phone={member.soDienThoai}
                    onEdit={() => openMember(member)}
                    onDelete={() => {
                      setRemovingMember(member);
                      setMemberError("");
                    }}
                  />
                ))}
              </div>
              {members.length === 0 ? (
                <div className="mt-3">
                  <EmptyState
                    title="Chưa có thành viên"
                    description="Chủ hộ đã được tính vào nhân khẩu. Thêm người khác trong hộ nếu cần."
                  />
                </div>
              ) : null}
            </section>
          </div>
        </>
      ) : null}

      <HouseholdForm
        open={editOpen}
        initial={household}
        managers={user?.role === "BCH" ? managers : undefined}
        onClose={() => setEditOpen(false)}
        onSaved={load}
      />

      <TransferHouseholdModal
        open={transferOpen}
        household={household}
        managers={managers}
        onClose={() => setTransferOpen(false)}
        onSaved={load}
      />

      <Modal
        open={memberOpen}
        title={editingMember ? "Sửa thành viên" : "Thêm thành viên"}
        onClose={() => setMemberOpen(false)}
      >
        <form onSubmit={saveMember} className="space-y-3">
          {memberError ? <Alert>{memberError}</Alert> : null}
          <Field label="Họ tên">
            <input
              className={inputClass}
              value={memberForm.hoTen}
              onChange={(e) =>
                setMemberForm({ ...memberForm, hoTen: e.target.value })
              }
            />
          </Field>
          <div>
            <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">
              Ngày sinh
            </p>
            <BirthDatePicker
              value={memberForm.ngaySinh}
              onChange={(ngaySinh) => setMemberForm({ ...memberForm, ngaySinh })}
              hintYear={
                editingMember && !isBirthDate(editingMember.ngaySinh)
                  ? birthYearOf(editingMember)
                  : null
              }
            />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">
              Quan hệ với chủ hộ
            </p>
            <Combobox
              value={memberForm.quanHe}
              onChange={(quanHe) => setMemberForm({ ...memberForm, quanHe })}
              options={QUAN_HE.map((item) => ({ value: item, label: item }))}
            />
          </div>
          <Field label="Số điện thoại">
            <input
              className={inputClass}
              value={memberForm.soDienThoai}
              onChange={(e) =>
                setMemberForm({ ...memberForm, soDienThoai: e.target.value })
              }
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setMemberOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={saving}>
              Lưu
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(removingMember)}
        title="Xóa thành viên"
        onClose={() => setRemovingMember(null)}
      >
        <div className="space-y-3">
          {memberError ? <Alert>{memberError}</Alert> : null}
          <p className="text-sm text-zinc-600">
            Xóa {removingMember?.hoTen} khỏi hộ.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRemovingMember(null)}>
              Hủy
            </Button>
            <Button variant="danger" disabled={saving} onClick={deleteMember}>
              Xóa
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={removingHouse}
        title="Xóa hộ dân"
        onClose={() => setRemovingHouse(false)}
      >
        <div className="space-y-3">
          <p className="text-sm text-zinc-600">
            Xóa hộ {household?.hoTen} và toàn bộ thành viên.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRemovingHouse(false)}>
              Hủy
            </Button>
            <Button variant="danger" disabled={saving} onClick={deleteHouse}>
              Xóa
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:items-start sm:gap-4">
      <dt className="flex items-center gap-2 text-sm text-zinc-500">
        <Icon className="h-4 w-4 shrink-0 text-[#146c3a]" />
        {label}
      </dt>
      <dd className="break-words text-sm font-semibold text-zinc-800 dark:text-zinc-100">
        {value}
      </dd>
    </div>
  );
}

function PersonRow({
  name,
  role,
  birth,
  fullDate,
  phone,
  highlight,
  onEdit,
  onDelete,
}: {
  name: string;
  role: string;
  birth?: string;
  fullDate?: boolean;
  phone?: string;
  highlight?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  return (
    <article
      className={`flex items-start gap-3 border-b border-zinc-100 px-3.5 py-3 last:border-b-0 dark:border-white/10 ${
        highlight ? "bg-[#e7f6ec]/70 dark:bg-[#22c55e]/10" : "bg-white dark:bg-transparent"
      }`}
    >
      <span
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xs font-bold ${
          highlight
            ? "bg-[#146c3a] text-white"
            : "bg-zinc-100 text-zinc-600 dark:bg-white/10 dark:text-zinc-200"
        }`}
      >
        {initials(name)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-semibold">{name}</p>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-600 dark:bg-white/10 dark:text-zinc-300">
            {role}
          </span>
        </div>
        <p className="mt-0.5 text-sm text-zinc-500">
          {fullDate ? `Sinh ngày ${birth || "—"}` : `Sinh năm ${birth || "—"}`}
        </p>
        {phone ? (
          <a
            href={`tel:${phone}`}
            className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#146c3a] hover:underline"
          >
            <Phone className="h-3.5 w-3.5" />
            {phone}
          </a>
        ) : (
          <p className="mt-1 text-sm text-zinc-400">Chưa có SĐT</p>
        )}
      </div>
      {onEdit || onDelete ? (
        <div className="flex shrink-0 gap-1">
          {onEdit ? (
            <button
              type="button"
              className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10"
              onClick={onEdit}
              aria-label="Sửa thành viên"
            >
              <Pencil className="h-4 w-4" />
            </button>
          ) : null}
          {onDelete ? (
            <button
              type="button"
              className="rounded-lg p-2 text-zinc-500 hover:bg-red-50 hover:text-red-600"
              onClick={onDelete}
              aria-label="Xóa thành viên"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

function Chip({
  children,
  tone = "ok",
}: {
  children: ReactNode;
  tone?: "ok" | "muted";
}) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        tone === "ok"
          ? "bg-[#e7f6ec] text-[#146c3a] dark:bg-[#22c55e]/15 dark:text-[#86efac]"
          : "bg-zinc-100 text-zinc-600 dark:bg-white/10 dark:text-zinc-300"
      }`}
    >
      {children}
    </span>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "H";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
