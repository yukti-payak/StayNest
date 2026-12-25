import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../api/axios";
import Navbar from "../components/Navbar";

const inputClass =
  "w-full h-12 px-4 border border-gray-300 rounded-xl text-base sm:text-sm bg-white focus:outline-none focus:border-rose-400 focus:ring-4 focus:ring-rose-100 transition";

const labelClass = "block text-sm font-semibold mb-1.5 text-gray-800";

const fields = [
  { name: "name", label: "Full name", type: "text", placeholder: "Yukti", autoComplete: "name" },
  { name: "email", label: "Email address", type: "email", placeholder: "yukti@gmail.com", autoComplete: "email" },
  { name: "password", label: "Password", type: "password", placeholder: "••••••••", autoComplete: "new-password" },
];

const Signup = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await API.post("/auth/register", formData);

      if (res.data) {
        localStorage.setItem("user", JSON.stringify(res.data));
      }

      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white sm:bg-gray-50 text-gray-900 flex flex-col sm:min-h-screen">
      <Navbar />

      <main className="flex-1 flex items-start sm:items-center justify-center px-4 sm:px-6 pt-6 pb-10 sm:py-10 lg:py-14">
        <div className="w-full max-w-md bg-white sm:border sm:border-gray-200 sm:rounded-3xl sm:shadow-lg sm:shadow-gray-200/60 sm:p-8 lg:p-10">
          <header className="mb-6 text-center">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Create an account
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Sign up to book stays and save your favourites.
            </p>
          </header>

          {error && (
            <div
              role="alert"
              className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl text-center break-words"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {fields.map(({ name, label, ...props }) => (
              <div key={name}>
                <label htmlFor={name} className={labelClass}>
                  {label}
                </label>
                <input
                  id={name}
                  name={name}
                  required
                  value={formData[name]}
                  onChange={handleChange}
                  className={inputClass}
                  {...props}
                />
              </div>
            ))}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 !mt-6 bg-rose-500 hover:bg-rose-600 text-white font-semibold rounded-xl transition shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Creating account…" : "Sign up"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-600">
            Already have an account?{" "}
            <Link to="/login" className="text-rose-600 font-semibold hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Signup;