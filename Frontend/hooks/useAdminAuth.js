import { useCallback, useEffect, useState } from "react";
import * as adminApi from "../api/admin.js";

export function useAdminAuth() {
  const [admin, setAdmin] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    adminApi
      .getCurrentAdmin()
      .then(({ admin: currentAdmin }) => {
        if (active) setAdmin(currentAdmin);
      })
      .catch((loadError) => {
        if (active) {
          console.error("Unable to load current admin:", loadError);
          setError(loadError.message);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (credentials) => {
    setError("");
    try {
      const result = await adminApi.loginAdmin(credentials);
      setAdmin(result.admin);
      return result.admin;
    } catch (loginError) {
      setError(loginError.message);
      throw loginError;
    }
  }, []);

  const signOut = useCallback(async () => {
    await adminApi.logoutAdmin();
    setAdmin(null);
    setError("");
  }, []);

  return { admin, isLoading, error, signIn, signOut };
}
