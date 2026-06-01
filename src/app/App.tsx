import { useState, useEffect } from "react";
import { useAuth } from "../state/authStore";
import { LoginScreen } from "./components/LoginScreen";
import { LoginFormScreen } from "./components/LoginFormScreen";
import { ForgotPasswordScreen } from "./components/ForgotPasswordScreen";
import { CreateNewPasswordScreen } from "./components/CreateNewPasswordScreen";
import { PasswordResetSuccessScreen } from "./components/PasswordResetSuccessScreen";
import { RegisterScreen } from "./components/RegisterScreen";
import { WelcomeSplashScreen } from "./components/WelcomeSplashScreen";
import { MainDashboard } from "./components/MainDashboard";

export default function App() {
  const { registerSessionExpiredHandler } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<"splash" | "login" | "forgot-password" | "create-new-password" | "reset-success" | "register" | "welcome-splash" | "home">("splash");
  const [resetEmail, setResetEmail] = useState("");

  useEffect(() => {
    registerSessionExpiredHandler(() => setCurrentScreen("login"));
  }, [registerSessionExpiredHandler]);
  const [resetToken, setResetToken] = useState("");
  const [loggedInUserName, setLoggedInUserName] = useState("");
  const [loggedInUserEmail, setLoggedInUserEmail] = useState("");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {currentScreen === "splash" && (
        <LoginScreen onGetStarted={() => setCurrentScreen("login")} />
      )}
      {currentScreen === "login" && (
        <LoginFormScreen 
          onForgotPassword={() => setCurrentScreen("forgot-password")}
          onRegister={() => setCurrentScreen("register")}
          onLoginSuccess={(userName) => {
            setLoggedInUserName(userName);
            setLoggedInUserEmail("aktif@test.com"); // Default email
            setCurrentScreen("welcome-splash");
          }}
        />
      )}
      {currentScreen === "forgot-password" && (
        <ForgotPasswordScreen 
          onBack={() => setCurrentScreen("login")}
          onSuccess={(email, token) => {
            setResetEmail(email);
            setResetToken(token);
            setCurrentScreen("create-new-password");
          }}
        />
      )}
      {currentScreen === "create-new-password" && (
        <CreateNewPasswordScreen 
          email={resetEmail}
          resetToken={resetToken}
          onBack={() => setCurrentScreen("forgot-password")}
          onSuccess={() => setCurrentScreen("reset-success")}
        />
      )}
      {currentScreen === "reset-success" && (
        <PasswordResetSuccessScreen 
          onBackToLogin={() => setCurrentScreen("login")}
        />
      )}
      {currentScreen === "register" && (
        <RegisterScreen 
          onBackToLogin={() => setCurrentScreen("login")}
        />
      )}
      {currentScreen === "welcome-splash" && (
        <WelcomeSplashScreen 
          onComplete={() => setCurrentScreen("home")}
        />
      )}
      {currentScreen === "home" && (
        <MainDashboard 
          userName={loggedInUserName}
          userEmail={loggedInUserEmail}
          onLogout={() => setCurrentScreen("login")}
        />
      )}
    </div>
  );
}