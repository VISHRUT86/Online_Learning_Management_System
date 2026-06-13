import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../../api/axios'
import { CheckCircle, XCircle, Loader, Award } from 'lucide-react'

export default function VerifyCertificate() {
  const { certificateId } = useParams()
  const [status, setStatus] = useState('loading')
  const [cert, setCert] = useState(null)

  useEffect(() => {
    api.get(`/certificates/verify/${certificateId}`)
      .then(({ data }) => {
        setCert(data.certificate)
        setStatus('success')
      })
      .catch(() => setStatus('error'))
  }, [certificateId])

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-8 text-center">

        {/* Loading */}
        {status === 'loading' && (
          <>
            <Loader size={48} className="animate-spin text-primary-600 mx-auto mb-4" />
            <p className="text-gray-600">Verifying certificate...</p>
          </>
        )}

        {/* Success */}
        {status === 'success' && cert && (
          <>
            <CheckCircle size={56} className="text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Valid Certificate
            </h2>

            <div className="bg-gray-50 rounded-xl p-5 text-left space-y-3 mb-6">
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Student</p>
                <p className="font-semibold text-gray-900">{cert.studentName}</p>
              </div>

              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Course</p>
                <p className="font-semibold text-gray-900">{cert.courseTitle}</p>
              </div>

              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Instructor</p>
                <p className="font-semibold text-gray-900">{cert.instructorName}</p>
              </div>

              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Issued On</p>
                <p className="font-semibold text-gray-900">
                  {cert.issuedAt &&
                    new Date(cert.issuedAt).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">
                  Certificate ID
                </p>
                <p className="font-mono text-sm text-primary-600">
                  {cert.certificateId}
                </p>
              </div>
            </div>

            {/* FIXED BUTTON */}
            {cert?.certificateUrl && (
              <a
                href={cert.certificateUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-primary inline-flex items-center gap-2"
              >
                <Award size={16} /> Download Certificate
              </a>
            )}
          </>
        )}

        {/* Error */}
        {status === 'error' && (
          <>
            <XCircle size={56} className="text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              Invalid Certificate
            </h2>
            <p className="text-gray-500 text-sm mb-6">
              This certificate ID was not found or is invalid.
            </p>
            <Link to="/" className="btn-secondary">Go Home</Link>
          </>
        )}

      </div>
    </div>
  )
}