// Общие стили — первыми: страничные *.css должны идти в бандле позже и переопределять их.
import './App.css'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import HomeRoute from './components/HomeRoute'
import AttemptPage from './pages/AttemptPage'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import RegisterPage from './pages/RegisterPage'
import TestPage from './pages/TestPage'
import TopicsPage from './pages/TopicsPage'
import SimpleNav from './components/SimpleNav'
import SiteFooter from './components/SiteFooter'
import { AuthProvider } from './auth/AuthContext'
import RequireAuth from './auth/RequireAuth'

export default function App() {
	return (
		<BrowserRouter>
			<AuthProvider>
				<div className="app">
					<SimpleNav />
					<div className="app__main">
						<Routes>
							<Route path="/" element={<HomeRoute />} />
							<Route path="/login" element={<LoginPage />} />
							<Route path="/register" element={<RegisterPage />} />
							<Route
								path="/dashboard"
								element={
									<RequireAuth>
										<DashboardPage />
									</RequireAuth>
								}
							/>
							<Route
								path="/topics"
								element={
									<RequireAuth>
										<TopicsPage />
									</RequireAuth>
								}
							/>
							<Route
								path="/tests/:testId"
								element={
									<RequireAuth>
										<TestPage />
									</RequireAuth>
								}
							/>
							<Route
								path="/attempts/:attemptId"
								element={
									<RequireAuth>
										<AttemptPage />
									</RequireAuth>
								}
							/>
							<Route path="*" element={<NotFoundPage />} />
						</Routes>
					</div>
					<SiteFooter />
				</div>
			</AuthProvider>
		</BrowserRouter>
	)
}
