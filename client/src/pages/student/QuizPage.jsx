import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import api from '../../api/axios'
import Spinner from '../../components/ui/Spinner'
import { CheckCircle, XCircle, ArrowLeft, RotateCcw } from 'lucide-react'
import toast from 'react-hot-toast'

export default function QuizPage() {
  const { quizId }   = useParams()
  const navigate     = useNavigate()

  const [quiz,        setQuiz]        = useState(null)
  const [answers,     setAnswers]     = useState({})
  const [result,      setResult]      = useState(null)
  const [loading,     setLoading]     = useState(true)
  const [submitting,  setSubmitting]  = useState(false)
  const [timeLeft,    setTimeLeft]    = useState(null)

  useEffect(() => {
    api.get(`/quiz/${quizId}`)
      .then(({ data }) => {
        setQuiz(data.quiz)
        if (data.quiz.timeLimit > 0) {
          setTimeLeft(data.quiz.timeLimit * 60)
        }
      })
      .catch(() => toast.error('Failed to load quiz'))
      .finally(() => setLoading(false))
  }, [quizId])

  // Countdown timer
  useEffect(() => {
    if (timeLeft === null || result) return
    if (timeLeft <= 0) { handleSubmit(); return }
    const timer = setInterval(() => setTimeLeft((t) => t - 1), 1000)
    return () => clearInterval(timer)
  }, [timeLeft, result])

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0')
    const s = (sec % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  const handleSelect = (questionId, optionIndex) => {
    if (result) return
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }))
  }

  const handleSubmit = async () => {
    if (Object.keys(answers).length < quiz.questions.length) {
      toast.error('Please answer all questions')
      return
    }
    setSubmitting(true)
    try {
      const payload = quiz.questions.map((q) => ({
        questionId:     q._id,
        selectedOption: answers[q._id] ?? -1,
      }))
      const { data } = await api.post(`/quiz/${quizId}/attempt`, { answers: payload })
      setResult(data.result)
      setTimeLeft(null)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <Spinner center />
  if (!quiz)   return null

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft size={16} /> Back
        </button>
        {timeLeft !== null && !result && (
          <div className={`font-mono text-sm font-bold px-3 py-1.5 rounded-lg ${
            timeLeft < 60
              ? 'bg-red-100 text-red-700'
              : 'bg-primary-100 text-primary-700'
          }`}>
            ⏱ {formatTime(timeLeft)}
          </div>
        )}
      </div>

      {/* Result */}
      {result ? (
        <div className="section-card text-center">
          <div className="mb-6">
            {result.passed ? (
              <CheckCircle size={64} className="text-green-500 mx-auto mb-3" />
            ) : (
              <XCircle size={64} className="text-red-400 mx-auto mb-3" />
            )}
            <h2 className="text-2xl font-bold text-gray-900">
              {result.passed ? 'Quiz Passed! 🎉' : 'Quiz Failed'}
            </h2>
            <p className="text-gray-500 text-sm mt-1">
              {result.passed
                ? 'Excellent work! You cleared the passing score.'
                : `You need ${result.passingScore}% to pass. Try again!`}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            {[
              { label: 'Score',      value: `${result.score}/${result.totalMarks}` },
              { label: 'Percentage', value: `${result.percentage}%` },
              { label: 'Attempt',    value: `#${result.attemptNumber}` },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 rounded-xl p-4">
                <p className="text-xs text-gray-500 mb-1">{label}</p>
                <p className="text-xl font-bold text-gray-900">{value}</p>
              </div>
            ))}
          </div>

          {/* Review answers */}
          <div className="text-left space-y-4 mb-6">
            {result.gradedAnswers.map((item, idx) => (
              <div key={idx} className={`rounded-xl p-4 border ${
                item.isCorrect
                  ? 'bg-green-50 border-green-200'
                  : 'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-start gap-2 mb-2">
                  {item.isCorrect
                    ? <CheckCircle size={16} className="text-green-600 mt-0.5 flex-shrink-0" />
                    : <XCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                  }
                  <p className="text-sm font-medium text-gray-900">
                    {idx + 1}. {item.questionText}
                  </p>
                </div>
                {!item.isCorrect && (
                  <p className="text-xs text-red-600 ml-6 mb-1">
                    Correct answer: Option {item.correctOption + 1}
                  </p>
                )}
                {item.explanation && (
                  <p className="text-xs text-gray-600 ml-6 bg-white/60 rounded p-2 mt-1">
                    💡 {item.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-3 justify-center">
            {!result.passed && (
              <button
                onClick={() => {
                  setResult(null)
                  setAnswers({})
                  if (quiz.timeLimit > 0) setTimeLeft(quiz.timeLimit * 60)
                }}
                className="btn-secondary flex items-center gap-2"
              >
                <RotateCcw size={15} /> Retry Quiz
              </button>
            )}
            <button onClick={() => navigate(-1)} className="btn-primary">
              Back to Course
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Quiz */}
          <div className="section-card mb-6">
            <h1 className="text-xl font-bold text-gray-900 mb-1">{quiz.title}</h1>
            <p className="text-sm text-gray-500">
              {quiz.questions.length} questions
              {quiz.passingScore && ` · ${quiz.passingScore}% to pass`}
              {quiz.timeLimit > 0 && ` · ${quiz.timeLimit} min limit`}
            </p>
          </div>

          <div className="space-y-5">
            {quiz.questions.map((q, qIdx) => (
              <div key={q._id} className="section-card">
                <p className="font-semibold text-gray-900 mb-4 text-sm">
                  {qIdx + 1}. {q.questionText}
                  <span className="text-xs text-gray-400 ml-2">
                    ({q.marks} mark{q.marks !== 1 ? 's' : ''})
                  </span>
                </p>
                <div className="space-y-2">
                  {q.options.map((opt, oIdx) => (
                    <button
                      key={oIdx}
                      onClick={() => handleSelect(q._id, oIdx)}
                      className={`w-full text-left px-4 py-3 rounded-lg border
                                   text-sm transition-all ${
                        answers[q._id] === oIdx
                          ? 'border-primary-500 bg-primary-50 text-primary-700 font-medium'
                          : 'border-gray-200 hover:border-gray-300 text-gray-700'
                      }`}
                    >
                      <span className="font-medium mr-2">
                        {String.fromCharCode(65 + oIdx)}.
                      </span>
                      {opt.text}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Submit */}
          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {Object.keys(answers).length}/{quiz.questions.length} answered
            </p>
            <button
              onClick={handleSubmit}
              disabled={submitting || Object.keys(answers).length < quiz.questions.length}
              className="btn-primary disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}