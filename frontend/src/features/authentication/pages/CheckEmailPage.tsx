
import { useLocation, useNavigate } from 'react-router'
import { Button } from '../../../components/ui/button'
import { AuthLayout } from '../components/AuthLayout'

export default function CheckEmailPage() {
    const navigate = useNavigate()
    const location = useLocation()
    const email = location.state?.email

    return (
        <AuthLayout title="Check your email">
            <p>
                We've sent a verification link to{' '}
                <strong>{email || 'your email address'}</strong>.
            </p>
            <p>
                Please check your inbox and follow the link
                to verify your account.
            </p>
            <Button onClick={() => navigate('/login', { replace: true })}>
                Back to login
            </Button>
        </AuthLayout>
    )
}
