import { useEffect, useState } from 'react'
import api from '../../api/axios'
import { Award, Download, ExternalLink } from 'lucide-react'
import Spinner from '../../components/ui/Spinner'

export default function MyCertificates() {
  const [certs, setCerts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/certificates/my')
      .then(({ data }) => setCerts(data.certificates || []))
      .catch(() => setCerts([]))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner center />

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="page-heading">My Certificates</h1>
      <p className="page-subheading">
        {certs.length} certificate{certs.length !== 1 ? 's' : ''} earned
      </p>

      {certs.length === 0 ? (
        <div className="section-card text-center py-16">
          <Award size={48} className="text-gray-200 mx-auto mb-4" />
          <h3 className="font-semibold text-gray-900 mb-2">No certificates yet</h3>
          <p className="text-gray-500 text-sm">
            Complete a course to earn your first certificate
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {certs.map((cert) => (
            <div key={cert._id} className="section-card">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Award size={24} className="text-yellow-600" />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 text-sm line-clamp-2">
                    {cert.course?.title || 'Course'}
                  </h3>

                  <p className="text-xs text-gray-500 mt-0.5">
                    {cert.course?.instructor?.name || 'Instructor'}
                  </p>

                  <p className="text-xs text-gray-400 mt-1">
                    Issued:{' '}
                    {cert.issuedAt
                      ? new Date(cert.issuedAt).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })
                      : 'N/A'}
                  </p>

                  <p className="text-xs font-mono text-primary-600 mt-1">
                    {cert.certificateId}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                {cert?.certificateUrl && (
                  <a
                    href={cert.certificateUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary text-xs py-2 flex items-center gap-1.5"
                  >
                    <Download size={13} /> Download
                  </a>
                )}

                {cert?.certificateId && (
                  <a
                    href={`/verify-certificate/${cert.certificateId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary text-xs py-2 flex items-center gap-1.5"
                  >
                    <ExternalLink size={13} /> Verify
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}