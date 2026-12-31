import {
  Alert,
  Button,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  inputClass,
} from "@/components/ui";
import { PageSizeSelect, type PageSize } from "@/components/ui/PageSizeSelect";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import { errorMessage } from "@/lib/format";
import { MilitiaCard, MilitiaList } from "@/lib/types";
import { KeyRound, Lock, Pencil, Search, Trash2, Unlock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, useCallback, useEffect, useState } from "react";

const emptyForm = {
  name: "",
  username: "",
  password: "",
  phone: "",
  khuVuc: "",
  ghiChu: "",
};

export default function DanQuanPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<MilitiaCard[]>([]);
  const [keyword, setKeyword] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(10);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<MilitiaCard | null>(null);
  const [passwordFor, setPasswordFor] = useState<MilitiaCard | null>(null);
  const [password, setPassword] = useState("");
  const [removing, setRemoving] = useState<MilitiaCard | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get<MilitiaList>("/users", {
        params: {
          q: search || undefined,
          page,
          limit: pageSize,
        },
      })
      .then((res) => {
        setItems(res.data.items);
        setTotal(res.data.total);
        setLimit(res.data.limit || pageSize);
        setError("");
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [search, page, pageSize]);

  useEffect(() => {
    if (!user) return;
    if (user.role !== "BCH") {
      router.replace("/");
      return;
    }
    load();
  }, [user, router, load]);

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(keyword.trim());
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
  };

  const openEdit = (item: MilitiaCard) => {
    setEditing(item);
    setForm({
      name: item.name,
      username: item.username,
      password: "",
      phone: item.phone || "",
      khuVuc: item.khuVuc || "",
      ghiChu: "",
    });
    setFormError("");
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const wasEditing = Boolean(editing);
    try {
      setSaving(true);
      setFormError("");
      if (editing) {
        await api.put(`/users/${editing._id}`, {
          name: form.name,
          phone: form.phone,
          khuVuc: form.khuVuc,
        });
      } else {
        await api.post("/users", form);
        setForm(emptyForm);
      }
      setEditing(null);
      setCreateOpen(false);
      if (!wasEditing && page !== 1) setPage(1);
      else load();
    } catch (err) {
      setFormError(errorMessage(err, "Không lưu được tài khoản"));
    } finally {
      setSaving(false);
    }
  };

  const toggleLock = async (item: MilitiaCard) => {
    try {
      await api.put(`/users/${item._id}`, { active: !item.active });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const resetPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!passwordFor) return;
    try {
      setSaving(true);
      setFormError("");
      await api.put(`/users/${passwordFor._id}/password`, { password });
      setPasswordFor(null);
      setPassword("");
    } catch (err) {
      setFormError(errorMessage(err, "Không đổi được mật khẩu"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!removing) return;
    try {
      setSaving(true);
      setFormError("");
      await api.delete(`/users/${removing._id}`);
      setRemoving(null);
      if (items.length === 1 && page > 1) setPage((value) => value - 1);
      else load();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Dân quân"
        description="Ban Chỉ Huy tạo tài khoản dân quân. Bấm vào tên để xem các hộ người đó đang quản lý."
        action={
          <Button
            onClick={() => {
              openCreate();
              setCreateOpen(true);
            }}
          >
            Thêm dân quân
          </Button>
        }
      />
      <form onSubmit={onSearch} className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            className={`${inputClass} pl-9`}
            placeholder="Tìm tên, tài khoản, khu vực, số điện thoại"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
        <Button type="submit" variant="ghost">Tìm</Button>
      </form>
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
      {loading ? <p className="text-sm text-zinc-500">Đang tải...</p> : null}
      {!loading && items.length === 0 ? (
        <EmptyState
          title={search ? "Không tìm thấy dân quân" : "Chưa có dân quân"}
          description={
            search
              ? "Đổi từ khóa tên, tài khoản, khu vực hoặc số điện thoại."
              : "Tạo tài khoản để bắt đầu giao hộ dân."
          }
        />
      ) : null}
      {items.length > 0 ? (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
          <table className="min-w-[760px] w-full text-left text-sm">
            <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Dân quân</th>
                <th className="px-4 py-3 font-semibold">Khu vực</th>
                <th className="px-4 py-3 font-semibold">SĐT</th>
                <th className="px-4 py-3 font-semibold">Hộ</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item._id} className="border-t border-zinc-100">
                  <td className="px-4 py-3">
                    <Link
                      href={`/dan-quan/${item._id}`}
                      className="font-semibold text-[#146c3a] hover:underline"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-zinc-500">@{item.username}</p>
                  </td>
                  <td className="px-4 py-3">{item.khuVuc || "—"}</td>
                  <td className="px-4 py-3">{item.phone || "—"}</td>
                  <td className="px-4 py-3">{item.householdCount}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${item.active ? "bg-[#e7f6ec] text-[#146c3a]" : "bg-red-50 text-red-600"}`}
                    >
                      {item.active ? "Đang hoạt động" : "Đã khóa"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <IconButton
                        label="Sửa"
                        onClick={() => {
                          openEdit(item);
                          setCreateOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </IconButton>
                      <IconButton
                        label="Đổi mật khẩu"
                        onClick={() => {
                          setPasswordFor(item);
                          setPassword("");
                          setFormError("");
                        }}
                      >
                        <KeyRound className="h-4 w-4" />
                      </IconButton>
                      <IconButton
                        label={item.active ? "Khóa" : "Mở khóa"}
                        onClick={() => toggleLock(item)}
                      >
                        {item.active ? (
                          <Lock className="h-4 w-4" />
                        ) : (
                          <Unlock className="h-4 w-4" />
                        )}
                      </IconButton>
                      <IconButton
                        label="Xóa"
                        onClick={() => {
                          setRemoving(item);
                          setFormError("");
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {!loading && total > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="flex flex-wrap items-center gap-2 text-zinc-500">
            <p>{total} dân quân</p>
            <PageSizeSelect
              value={pageSize}
              onChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
            <p>dòng/trang</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
              Trước
            </Button>
            <span>
              {page}/{Math.max(1, Math.ceil(total / limit))}
            </span>
            <Button
              variant="ghost"
              disabled={page >= Math.max(1, Math.ceil(total / limit))}
              onClick={() => setPage((value) => value + 1)}
            >
              Sau
            </Button>
          </div>
        </div>
      ) : null}

      <Modal
        open={createOpen}
        title={editing ? "Sửa dân quân" : "Thêm dân quân"}
        onClose={() => {
          setCreateOpen(false);
          setEditing(null);
        }}
      >
        <form onSubmit={save} className="space-y-3">
          {formError ? <Alert>{formError}</Alert> : null}
          <Field label="Họ tên">
            <input
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </Field>
          {!editing ? (
            <>
              <Field label="Tên đăng nhập">
                <input
                  className={inputClass}
                  value={form.username}
                  onChange={(e) =>
                    setForm({ ...form, username: e.target.value })
                  }
                  required
                />
              </Field>
              <Field label="Mật khẩu">
                <input
                  type="password"
                  className={inputClass}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  required
                />
              </Field>
            </>
          ) : null}
          <Field label="Số điện thoại">
            <input
              className={inputClass}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </Field>
          <Field label="Khu vực phụ trách">
            <input
              className={inputClass}
              value={form.khuVuc}
              onChange={(e) => setForm({ ...form, khuVuc: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              onClick={() => {
                setCreateOpen(false);
                setEditing(null);
              }}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Đang lưu..." : "Lưu"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(passwordFor)}
        title={`Đổi mật khẩu · ${passwordFor?.name || ""}`}
        onClose={() => setPasswordFor(null)}
      >
        <form onSubmit={resetPassword} className="space-y-3">
          {formError ? <Alert>{formError}</Alert> : null}
          <Field label="Mật khẩu mới">
            <input
              type="password"
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPasswordFor(null)}>
              Hủy
            </Button>
            <Button type="submit" disabled={saving}>
              Cập nhật
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(removing)}
        title="Xóa tài khoản dân quân"
        onClose={() => setRemoving(null)}
      >
        <div className="space-y-3">
          {formError ? <Alert>{formError}</Alert> : null}
          <p className="text-sm text-zinc-600">
            Xóa tài khoản <b>{removing?.name}</b>. Chỉ xóa được khi người này
            không còn hộ dân phụ trách.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRemoving(null)}>
              Hủy
            </Button>
            <Button variant="danger" onClick={remove} disabled={saving}>
              Xóa
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function IconButton({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
    >
      {children}
    </button>
  );
}
