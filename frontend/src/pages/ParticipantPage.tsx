import { useEffect, useMemo, useState } from 'react';
import { api, EventDto, PollDto, QuestionDto } from '../api/client';

type ParticipantPageProps = {
  eventId: string;
  event: EventDto | null;
};

export function ParticipantPage({ eventId, event }: ParticipantPageProps) {
  const [polls, setPolls] = useState<PollDto[]>([]);
  const [questions, setQuestions] = useState<QuestionDto[]>([]);
  const [questionInput, setQuestionInput] = useState('');
  const [message, setMessage] = useState('');

  async function loadData() {
    if (!eventId) return;
    const requests: Array<Promise<unknown>> = [];
    if (event?.allowPoll) requests.push(api.getPolls(eventId));
    if (event?.allowQuestions) requests.push(api.getQuestions(eventId));

    if (requests.length === 0) {
      setPolls([]);
      setQuestions([]);
      return;
    }

    const results = await Promise.all(requests);
    let idx = 0;
    if (event?.allowPoll) {
      setPolls(results[idx] as PollDto[]);
      idx += 1;
    } else {
      setPolls([]);
    }
    if (event?.allowQuestions) {
      setQuestions(results[idx] as QuestionDto[]);
    } else {
      setQuestions([]);
    }
  }

  useEffect(() => {
    setMessage('');
    if (!eventId || !event) return;
    void loadData();
  }, [eventId, event?.allowPoll, event?.allowQuestions]);

  const activePoll = useMemo(() => polls.find((poll) => poll.isOpen), [polls]);

  async function vote(option: string) {
    if (!activePoll) return;
    await api.votePoll(activePoll.id, option);
    setMessage('Vote enregistre.');
    await loadData();
  }

  async function submitQuestion() {
    if (!eventId || !questionInput.trim()) return;
    await api.submitQuestion(eventId, questionInput.trim());
    setQuestionInput('');
    setMessage('Question envoyee.');
    await loadData();
  }

  async function upvoteQuestion(id: string) {
    await api.upvoteQuestion(id);
    await loadData();
  }

  if (!eventId || !event) {
    return (
      <section className="card-stack">
        <article className="card">
          <p>Ouvrez l'application avec le QR code ou le lien court de l'evenement.</p>
        </article>
      </section>
    );
  }

  return (
    <section className="card-stack">
      <article className="card">
        <h2>{event.title}</h2>
        <p>
          {new Date(event.eventDate).toLocaleString('fr-FR')} - {event.location}
        </p>
      </article>

      {event.allowPoll ? (
        <article className="card">
          <h2>Vote en direct</h2>
          {activePoll ? (
            <>
              <p>Sondage actif: {activePoll.question}</p>
              <div className="action-row">
                {activePoll.options.map((option) => (
                  <button key={option.id} className="btn-primary" onClick={() => void vote(option.label)}>
                    {option.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p>Aucun sondage ouvert actuellement.</p>
          )}
        </article>
      ) : null}

      {event.allowQuestions ? (
        <>
          <article className="card">
            <h2>Poser une question anonyme</h2>
            <textarea
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder="Entrez votre question"
              rows={4}
            />
            <button className="btn-primary" onClick={() => void submitQuestion()}>
              Envoyer
            </button>
          </article>

          <article className="card">
            <h2>Questions populaires</h2>
            {questions.filter((q) => q.status !== 'rejected').map((q) => (
              <div className="question-row" key={q.id}>
                <span>{q.content}</span>
                <div className="action-row">
                  <span>{q.upvotes} votes</span>
                  <button className="btn-success" onClick={() => void upvoteQuestion(q.id)}>
                    Voter question
                  </button>
                </div>
              </div>
            ))}
          </article>
        </>
      ) : null}

      {message ? <p className="info-text">{message}</p> : null}
    </section>
  );
}
