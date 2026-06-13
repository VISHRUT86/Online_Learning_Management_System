import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import { Plus, Trash2, CheckCircle, Loader } from 'lucide-react'
import toast from 'react-hot-toast'

const emptyQuestion = () => ({
  questionText: '',
  marks: 1,
  explanation: '',
  options: [
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
  ],
})

export default function AddQuiz() {
  const { id: courseId } = useParams()
  const navigate         = useNavigate()

  const [title,        setTitle]        = useState('')
  const [passingScore, setPassingScore] = useState(60)
  const [timeLimit,    setTimeLimit]    = useState(0)
  const [questions,    setQuestions]    = useState([emptyQuestion()])
  const [submitting,   setSubmitting]   = useState(false)

  const addQuestion = () => setQuestions([...questions, emptyQuestion()])

  const removeQuestion = (idx) =>
    setQuestions(questions.filter((_, i) => i !== idx))

  const updateQuestion = (idx, field, value) => {
    const updated = [...questions]
    updated[idx] = { ...updated[idx], [field]: value }
    setQuestions(updated)
  }

  const updateOption = (qIdx, oIdx, field, value) => {
    const updated = [...questions]
    updated[qIdx].options[oIdx] = { ...updated[qIdx].options[oIdx], [field]: value }
    setQuestions(updated)
  }

  const setCorrectOption = (qIdx, oIdx) => {
    const updated = [...questions]
    updated[qIdx].options = updated[qIdx].options.map((o, i) => ({
      ...o, isCorrect: i === oIdx,
    }))
    setQuestions(updated)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    for (const q of questions) {
      if (!q.options.some((o) => o.isCorrect)) {
        toast.error(`"${q.questionText}" has no correct answer`)
        return
      }
    }
    setSubmitting(true)
    try {
      await api.post(`/quiz/course/${courseId}`, {
        title, passingScore, timeLimit, questions,
      })
      toast.success('Quiz created successfully!')
      navigate(`/instructor/courses/${courseId}/lectures`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create quiz')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="page-heading">Add Quiz</h1>
      <p className="page-subheading">Create a quiz for your course</p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="section-card space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Quiz Title *
            </label>
            <input type="text" className="input-field"
                   placeholder="e.g. React Basics Quiz"
                   value={title}
                   onChange={(e) => setTitle(e.target.value)}
                   required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Passing Score (%)
              </label>
              <input type="number" className="input-field" min="1" max="100"
                     value={passingScore}
                     onChange={(e) => setPassingScore(Number(e.target.value))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Time Limit (minutes, 0 = no limit)
              </label>
              <input type="number" className="input-field" min="0"
                     value={timeLimit}
                     onChange={(e) => setTimeLimit(Number(e.target.value))} />
            </div>
          </div>
        </div>

        {/* Questions */}
        {questions.map((q, qIdx) => (
          <div key={qIdx} className="section-card">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-gray-700">
                Question {qIdx + 1}
              </span>
              {questions.length > 1 && (
                <button type="button" onClick={() => removeQuestion(qIdx)}
                  className="text-red-500 hover:text-red-700 p-1">
                  <Trash2 size={15} />
                </button>
              )}
            </div>

            <div className="space-y-3">
              <input type="text" className="input-field"
                     placeholder="Question text..."
                     value={q.questionText}
                     onChange={(e) =>
                       updateQuestion(qIdx, 'questionText', e.target.value)}
                     required />

              <div className="grid grid-cols-2 gap-3">
                {q.options.map((opt, oIdx) => (
                  <div key={oIdx} className={`flex items-center gap-2 p-3 rounded-lg
                       border-2 transition-all ${
                         opt.isCorrect
                           ? 'border-green-500 bg-green-50'
                           : 'border-gray-200'
                       }`}>
                    <button
                      type="button"
                      onClick={() => setCorrectOption(qIdx, oIdx)}
                      className={`flex-shrink-0 w-5 h-5 rounded-full border-2 flex
                                   items-center justify-center transition-all ${
                        opt.isCorrect
                          ? 'border-green-500 bg-green-500'
                          : 'border-gray-300 hover:border-green-400'
                      }`}
                    >
                      {opt.isCorrect && (
                        <CheckCircle size={12} className="text-white" />
                      )}
                    </button>
                    <input
                      type="text"
                      className="flex-1 text-sm bg-transparent outline-none
                                 placeholder-gray-400"
                      placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                      value={opt.text}
                      onChange={(e) => updateOption(qIdx, oIdx, 'text', e.target.value)}
                      required
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Marks</label>
                  <input type="number" className="input-field text-sm" min="0.5" step="0.5"
                         value={q.marks}
                         onChange={(e) =>
                           updateQuestion(qIdx, 'marks', Number(e.target.value))} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Explanation (optional)
                  </label>
                  <input type="text" className="input-field text-sm"
                         placeholder="Brief explanation..."
                         value={q.explanation}
                         onChange={(e) =>
                           updateQuestion(qIdx, 'explanation', e.target.value)} />
                </div>
              </div>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={addQuestion}
          className="btn-secondary w-full flex items-center justify-center gap-2"
        >
          <Plus size={16} /> Add Question
        </button>

        <div className="flex gap-3">
          <button type="button"
            onClick={() => navigate(`/instructor/courses/${courseId}/lectures`)}
            className="btn-secondary flex-1">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary flex-1">
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader size={16} className="animate-spin" /> Creating...
              </span>
            ) : 'Create Quiz'}
          </button>
        </div>
      </form>
    </div>
  )
}