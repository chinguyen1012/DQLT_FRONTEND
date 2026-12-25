import { StatefulButton } from "@/components/motion/MotionBits";
import { TextHighlight } from "@/components/nextui/text-highlight";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import api from "@/lib/api";
import { errorMessage } from "@/lib/format";
import { SessionUser } from "@/lib/types";
import { Eye, EyeOff, Moon, Shield, Sun, Users } from "lucide-react";
import { FormEvent, useState } from "react";

export default function LoginPage() {
  const { setUser } = useAuth();
  const { theme, toggle } = useTheme();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError("Nhập tài khoản và mật khẩu");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const res = await api.post<{ access_token: string; user: SessionUser }>(
        "/auth/login",
        { username: username.trim(), password, rememberMe: remember },
      );
      localStorage.setItem("token", res.data.access_token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      setSuccess(true);
      setUser(res.data.user);
    } catch (err) {
      setError(errorMessage(err, "Đăng nhập thất bại"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#d7e3db] p-4 dark:bg-[#07110c]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(74,222,128,0.28),transparent_36%),radial-gradient(circle_at_80%_70%,rgba(20,83,45,0.22),transparent_34%)]" />
      <button
        type="button"
        onClick={toggle}
        className="absolute right-4 top-4 z-10 rounded-xl bg-white/70 p-2 text-zinc-700 backdrop-blur dark:bg-white/10 dark:text-zinc-100"
        aria-label={
          theme === "dark" ? "Chuyển giao diện sáng" : "Chuyển giao diện tối"
        }
      >
        {theme === "dark" ? (
          <Sun className="h-4 w-4" />
        ) : (
          <Moon className="h-4 w-4" />
        )}
      </button>
      <div className="relative grid w-full max-w-[920px] overflow-hidden rounded-[28px] border border-white/50 bg-white/80 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.35)] backdrop-blur-xl dark:border-white/10 dark:bg-[#102018]/80 md:min-h-[560px] md:grid-cols-2">
        <section className="relative flex flex-col justify-between bg-[#102117] p-7 text-white md:p-9">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(74,222,128,0.28),transparent_42%),radial-gradient(circle_at_80%_80%,rgba(6,78,59,0.7),transparent_40%)]" />
          <div className="relative flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10">
              <Shield className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold">DQLT</span>
          </div>
          <div className="relative space-y-3">
            <h1 className="text-3xl font-bold leading-tight">
              <TextHighlight
                markerColor="#22c55e"
                fromColor="#ffffff"
                toColor="#052e16"
              >
                Dân quân quản lý hộ dân
              </TextHighlight>
            </h1>
            <p className="text-sm leading-relaxed text-white/75">
              Dân quân theo dõi, cập nhật thông tin hộ dân theo địa bàn được
              phân công.{" "}
            </p>
          </div>
          <div className="relative flex items-center gap-2 text-sm text-white/70">
            <Users className="h-4 w-4" />
            BCH → Dân quân → Hộ dân
          </div>
        </section>

        <form
          onSubmit={submit}
          className="flex flex-col justify-center gap-4 p-7 text-[#14201a] dark:text-[#e8f3ec] md:p-10"
        >
          <div>
            <h2 className="text-2xl font-bold">Đăng nhập</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Dùng tài khoản Ban Chỉ Huy hoặc dân quân.
            </p>
          </div>
          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          ) : null}
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Tài khoản</span>
            <input
              className="w-full rounded-2xl bg-zinc-100 px-4 py-3.5 text-base outline-none focus:bg-white focus:ring-2 focus:ring-[#1f7a45]/30 dark:bg-white/5 dark:focus:bg-[#0d1a14]"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Mật khẩu</span>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                className="w-full rounded-2xl bg-zinc-100 px-4 py-3.5 pr-12 text-base outline-none focus:bg-white focus:ring-2 focus:ring-[#1f7a45]/30 dark:bg-white/5 dark:focus:bg-[#0d1a14]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500"
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Ghi nhớ đăng nhập
          </label>
          <StatefulButton
            type="submit"
            disabled={loading || success}
            loading={loading}
            success={success}
          >
            Vào hệ thống
          </StatefulButton>
          <p className="text-xs text-zinc-400">
            Liên hệ Ban Chỉ Huy nếu chưa có tài khoản.
          </p>
        </form>
      </div>
    </div>
  );
}
