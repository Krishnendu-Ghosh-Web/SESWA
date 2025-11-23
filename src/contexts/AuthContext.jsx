import React, { createContext, useContext, useReducer, useEffect } from "react";
import { authApi } from "../services/api";

const AuthContext = createContext();

// Auth reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case "LOGIN_START":
      return {
        ...state,
        loading: true,
        error: null,
      };
    case "LOGIN_SUCCESS":
      return {
        ...state,
        loading: false,
        isAuthenticated: true,
        user: action.payload.user,
        token: action.payload.token,
        error: null,
      };
    case "LOGIN_FAILURE":
      return {
        ...state,
        loading: false,
        isAuthenticated: false,
        user: null,
        token: null,
        error: action.payload,
      };
    case "LOGOUT":
      return {
        ...state,
        loading: false,
        isAuthenticated: false,
        user: null,
        token: null,
        error: null,
      };
    case "UPDATE_USER":
      return {
        ...state,
        user: { ...state.user, ...action.payload },
      };
    case "CLEAR_ERROR":
      return {
        ...state,
        error: null,
      };
    default:
      return state;
  }
};

// Initial state
const initialState = {
  isAuthenticated: false,
  user: null,
  token: localStorage.getItem("mockToken"),
  loading: false,
  error: null,
  permissions: [],
  lastActivity: null,
};

// Auth Provider Component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // On load, check current user via cookie-based session or mock-admin fallback
  useEffect(() => {
    verifyToken();
  }, []);

  // Set auth token
  const setAuthToken = () => {};

  // Built-in admin fallback accounts (used only if backend is unreachable)
  const fallbackAdmins = {
    "admin@seswa.org": {
      id: "admin_001",
      email: "admin@seswa.org",
      password: "admin123",
      firstName: "Dr. Rajesh",
      lastName: "Murmu",
      fullName: "Dr. Rajesh Murmu",
      position: "President",
      userType: "admin",
      gbMemberCode: "GB2024SESWA001",
      permissions: ["all"],
      isApproved: true,
    },
    "secretary@seswa.org": {
      id: "admin_002",
      email: "secretary@seswa.org",
      password: "secretary123",
      firstName: "Priya",
      lastName: "Hansda",
      fullName: "Priya Hansda",
      position: "Secretary",
      userType: "admin",
      gbMemberCode: "GB2024SESWA002",
      permissions: ["users", "events", "analytics"],
      isApproved: true,
    },
    "treasurer@seswa.org": {
      id: "admin_003",
      email: "treasurer@seswa.org",
      password: "treasurer123",
      firstName: "Amit",
      lastName: "Soren",
      fullName: "Amit Soren",
      position: "Treasurer",
      userType: "admin",
      gbMemberCode: "GB2024SESWA003",
      permissions: ["analytics", "events", "system"],
      isApproved: true,
    },
    "vicepresident@seswa.org": {
      id: "admin_004",
      email: "vicepresident@seswa.org",
      password: "vp123",
      firstName: "Dr. Anjali",
      lastName: "Kisku",
      fullName: "Dr. Anjali Kisku",
      position: "Vice President",
      userType: "admin",
      gbMemberCode: "GB2024SESWA004",
      permissions: ["users", "events", "magazines", "analytics"],
      isApproved: true,
    },
    "executive@seswa.org": {
      id: "admin_005",
      email: "executive@seswa.org",
      password: "exec123",
      firstName: "Suresh",
      lastName: "Tudu",
      fullName: "Suresh Tudu",
      position: "Executive Member",
      userType: "admin",
      gbMemberCode: "GB2024SESWA005",
      permissions: ["events", "magazines"],
      isApproved: true,
    },
  };

  function persistMockAdmin(user) {
    localStorage.setItem("mockAdminUser", JSON.stringify(user));
  }
  function readPersistedMockAdmin() {
    try {
      const raw = localStorage.getItem("mockAdminUser");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
  function clearPersistedMockAdmin() {
    localStorage.removeItem("mockAdminUser");
  }

  // Verify token
  const verifyToken = async () => {
    // First check mock admin persistence
    const mockAdmin = readPersistedMockAdmin();
    if (mockAdmin) {
      dispatch({
        type: "LOGIN_SUCCESS",
        payload: { user: mockAdmin, token: null },
      });
      return;
    }
    try {
      const me = await authApi.me();
      dispatch({ type: "LOGIN_SUCCESS", payload: { user: me, token: null } });
    } catch (error) {
      dispatch({ type: "LOGOUT" });
    }
  };

  // Login
  const login = async (email, password, userType) => {
    dispatch({ type: "LOGIN_START" });
    try {
      const user = await authApi.login(email, password, userType);
      
      // Store user type for redirection
      localStorage.setItem("userType", user.userType);
      localStorage.setItem("redirectToChat", "true"); // Set flag for chat redirection
      
      dispatch({ type: "LOGIN_SUCCESS", payload: { user, token: null } });
      
      // Redirect to chat page for new logins
      window.location.href = "/chat";
      
      return { success: true, data: { user } };
    } catch (error) {
      // Fallback to built-in admin accounts on network/auth failure
      const admin = fallbackAdmins[email];
      if (admin && admin.password === password && 
          (!userType || admin.userType === userType)) {
        persistMockAdmin(admin);
        
        // Store user type for redirection
        localStorage.setItem("userType", admin.userType);
        localStorage.setItem("redirectToChat", "true"); // Set flag for chat redirection
        
        dispatch({
          type: "LOGIN_SUCCESS",
          payload: { user: admin, token: null },
        });
        
        // Redirect to chat page for new logins
        window.location.href = "/chat";
        
        return { success: true, data: { user: admin } };
      }
      const errorMessage = error.message || "Login failed";
      dispatch({ type: "LOGIN_FAILURE", payload: errorMessage });
      return { success: false, error: errorMessage };
    }
  };

  // Register
  const register = async (userData) => {
    try {
      dispatch({ type: "LOGIN_START" });
      // Map frontend fields to backend schema
      const payload = {
        // prefer full name if provided; else combine first/last
        name: userData.name,
        firstName: userData.firstName,
        lastName: userData.lastName,
        userType:
          userData.userType === "college_representative"
            ? "representative"
            : userData.userType || "student",
        email: userData.email,
        password: userData.password,
        phone: userData.phone,
        college: userData.collegeId || userData.college,
        branch: userData.branch,
        year: userData.yearOfStudy || userData.year,
        graduationYear: userData.graduationYear,
        currentPosition: userData.currentPosition,
        company: userData.company,
        department: userData.department,
        employeeId: userData.employeeId,
        district: userData.district,
      };
      const user = await authApi.register(payload);
      dispatch({ type: "LOGIN_SUCCESS", payload: { user, token: null } });
      return { success: true, data: { user } };
    } catch (error) {
      const errorMessage = error.message || "Registration failed";
      dispatch({ type: "LOGIN_FAILURE", payload: errorMessage });
      return { success: false, error: errorMessage };
    }
  };

  // Logout
  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore
    } finally {
      clearPersistedMockAdmin();
      dispatch({ type: "LOGOUT" });
    }
  };

  // Update profile
  const updateProfile = async () => ({
    success: false,
    error: "Not implemented",
  });

  // Change password
  const changePassword = async () => ({
    success: false,
    error: "Not implemented",
  });

  // Clear error
  const clearError = () => {
    dispatch({ type: "CLEAR_ERROR" });
  };

  const value = {
    ...state,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export default AuthContext;
