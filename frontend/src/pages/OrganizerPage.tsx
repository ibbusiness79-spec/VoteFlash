import { useEffect, useMemo, useState } from 'react';
import { api, EventAccessDto, EventDto, PollDto, QuestionDto } from '../api/client';

type OrganizerPageProps = {
  eventId: string;
  selectedEvent: EventDto | null;
  events: EventDto[];
  onEventSelected: (eventId: string) => void;
  onEventsReload: () => void;
  onEventCreated: (eventId: string) => void;
};

type OrganizerView = 'create_event' | 'lists' | 'stats';

function formatDate(value: string) {
  return new Date(value).toLocaleString('fr-FR');
}

export function OrganizerPage({
  eventId,
  selectedEvent,
  events,
  onEventSelected,
  onEventsReload,
  onEventCreated,
}: OrganizerPageProps) {
  const [activeView, setActiveView] = useState<OrganizerView>('create_event');
  const [polls, setPolls] = useState<PollDto[]>([]);
  const [questions, setQuestions] = useState<QuestionDto[]>([]);
  const [access, setAccess] = useState<EventAccessDto | null>(null);

  const [eventTitle, setEventTitle] = useState('Assemblee VoteFlash');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('Salle principale');
  const [allowPoll, setAllowPoll] = useState(true);
  const [allowQuestions, setAllowQuestions] = useState(true);

  const [questionText, setQuestionText] = useState('Le plan strategique 2026 est-il valide ?');
  const [pollType, setPollType] = useState<'yes_no' | 'multi' | 'scale_1_5'>('yes_no');
  const [multiOptions, setMultiOptions] = useState('Option A, Option B');

  const stats = useMemo(() => {
    const totalPolls = polls.length;
    const openPolls = polls.filter((poll) => poll.isOpen).length;
    const totalPollVotes = polls.reduce(
      (sum, poll) => sum + poll.options.reduce((acc, option) => acc + option.voteCount, 0),
      0,
    );

    const totalQuestions = questions.length;
    const pendingQuestions = questions.filter((q) => q.status === 'pending').length;
    const approvedQuestions = questions.filter((q) => q.status === 'approved').length;
    const rejectedQuestions = questions.filter((q) => q.status === 'rejected').length;
    const totalQuestionVotes = questions.reduce((sum, q) => sum + q.upvotes, 0);

    return {
      totalPolls,
      openPolls,
      totalPollVotes,
      totalQuestions,
      pendingQuestions,
      approvedQuestions,
      rejectedQuestions,
      totalQuestionVotes,
    };
  }, [polls, questions]);

  async function loadData() {
    if (!eventId) return;
    const [pollData, questionData, accessInfo] = await Promise.all([
      api.getPolls(eventId),
      api.getQuestions(eventId),
      api.getEventAccess(eventId),
    ]);
    setPolls(pollData);
    setQuestions(questionData);
    setAccess(accessInfo);
  }

  useEffect(() => {
    if (!eventId) {
      setAccess(null);
      setPolls([]);
      setQuestions([]);
      return;
    }
    void loadData();
  }, [eventId]);

  async function createEvent() {
    if (!eventTitle.trim() || !eventDate || !eventLocation.trim()) return;
    const created = await api.createEvent({
      title: eventTitle.trim(),
      eventDate,
      location: eventLocation.trim(),
      allowPoll,
      allowQuestions,
    });
    onEventCreated(created.id);
  }

  async function createPoll() {
    if (!eventId || !questionText.trim()) return;
    const options =
      pollType === 'multi'
        ? multiOptions
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean)
        : undefined;
    await api.createPoll(eventId, questionText.trim(), pollType, options);
    await loadData();
  }

  async function moderate(id: string, status: 'approved' | 'rejected') {
    await api.moderateQuestion(id, status);
    await loadData();
  }

  async function setPollState(id: string, isOpen: boolean) {
    if (isOpen) {
      await api.closePoll(id);
    } else {
      await api.openPoll(id);
    }
    await loadData();
  }

  return (
    <section className="card-stack">
      <div className="nav-cards">
        <button
          className={`nav-card ${activeView === 'create_event' ? 'active' : ''}`}
          onClick={() => setActiveView('create_event')}
        >
          <h3>Creer un evenement</h3>
          <p>Nom, date, lieu, QR code et lien court</p>
        </button>

        <button className={`nav-card ${activeView === 'lists' ? 'active' : ''}`} onClick={() => setActiveView('lists')}>
          <h3>Liste des questions et sondages</h3>
          <p>Creation, ouverture/fermeture, moderation</p>
        </button>

        <button className={`nav-card ${activeView === 'stats' ? 'active' : ''}`} onClick={() => setActiveView('stats')}>
          <h3>Statistiques</h3>
          <p>Vue consolidee des votes et questions</p>
        </button>
      </div>

      {activeView === 'create_event' ? (
        <article className="card">
          <h2>Creer un evenement</h2>
          <input value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="Nom evenement" />
          <div className="action-row">
            <input type="datetime-local" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
            <input value={eventLocation} onChange={(e) => setEventLocation(e.target.value)} placeholder="Lieu" />
          </div>
          <div className="toggle-row">
            <label>
              <input type="checkbox" checked={allowPoll} onChange={(e) => setAllowPoll(e.target.checked)} /> Activer les
              sondages
            </label>
            <label>
              <input
                type="checkbox"
                checked={allowQuestions}
                onChange={(e) => setAllowQuestions(e.target.checked)}
              />{' '}
              Activer les questions anonymes
            </label>
          </div>
          <div className="action-row">
            <button className="btn-success" onClick={() => void createEvent()}>
              Creer
            </button>
            <button className="btn-primary" onClick={onEventsReload}>
              Actualiser liste
            </button>
          </div>

          <h3>Evenement actif</h3>
          <select value={eventId} onChange={(e) => onEventSelected(e.target.value)}>
            <option value="">Selectionnez un evenement</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title} - {formatDate(event.eventDate)} - {event.location}
              </option>
            ))}
          </select>

          {selectedEvent && access ? (
            <div className="access-block">
              <p>
                <strong>Lien court:</strong> <a href={access.joinUrl}>{access.joinUrl}</a>
              </p>
              <p>
                <strong>Code:</strong> {access.shortCode}
              </p>
              <img src={access.qrCodeDataUrl} alt="QR code participant" className="qr-code" />
            </div>
          ) : null}
        </article>
      ) : null}

      {activeView === 'lists' ? (
        <article className="card">
          <h2>Liste des questions et sondages</h2>
          {!selectedEvent ? <p>Selectionnez un evenement pour afficher les donnees.</p> : null}

          {selectedEvent?.allowPoll ? (
            <>
              <h3>Creer un sondage</h3>
              <input value={questionText} onChange={(e) => setQuestionText(e.target.value)} placeholder="Question" />
              <div className="action-row">
                <select value={pollType} onChange={(e) => setPollType(e.target.value as 'yes_no' | 'multi' | 'scale_1_5')}>
                  <option value="yes_no">Oui / Non</option>
                  <option value="scale_1_5">Echelle 1-5</option>
                  <option value="multi">Choix multiple</option>
                </select>
                <button className="btn-primary" onClick={() => void createPoll()}>
                  Lancer
                </button>
              </div>
              {pollType === 'multi' ? (
                <input
                  value={multiOptions}
                  onChange={(e) => setMultiOptions(e.target.value)}
                  placeholder="Option A, Option B"
                />
              ) : null}

              <h3>Sondages</h3>
              {polls.length === 0 ? <p>Aucun sondage.</p> : null}
              {polls.map((poll) => (
                <div className="question-row" key={poll.id}>
                  <strong>{poll.question}</strong>
                  <span>Statut: {poll.isOpen ? 'Ouvert' : 'Ferme'}</span>
                  <div className="action-row">
                    {poll.options.map((opt) => (
                      <span key={opt.id}>
                        {opt.label}: {opt.voteCount}
                      </span>
                    ))}
                  </div>
                  <button
                    className={poll.isOpen ? 'btn-danger' : 'btn-success'}
                    onClick={() => void setPollState(poll.id, poll.isOpen)}
                  >
                    {poll.isOpen ? 'Cloturer' : 'Ouvrir'}
                  </button>
                </div>
              ))}
            </>
          ) : null}

          {selectedEvent?.allowQuestions ? (
            <>
              <h3>Questions anonymes</h3>
              {questions.length === 0 ? <p>Aucune question.</p> : null}
              {questions.map((q) => (
                <div className="question-row" key={q.id}>
                  <span>{q.content}</span>
                  <span>{q.upvotes} votes</span>
                  <span>Statut: {q.status}</span>
                  <div className="action-row">
                    <button className="btn-success" onClick={() => void moderate(q.id, 'approved')}>
                      Approuver
                    </button>
                    <button className="btn-danger" onClick={() => void moderate(q.id, 'rejected')}>
                      Rejeter
                    </button>
                  </div>
                </div>
              ))}
            </>
          ) : null}
        </article>
      ) : null}

      {activeView === 'stats' ? (
        <article className="card">
          <h2>Statistiques</h2>
          {!selectedEvent ? <p>Selectionnez un evenement pour afficher les statistiques.</p> : null}
          {selectedEvent ? (
            <div className="stats-grid">
              <div className="stat-item">
                <span>Sondages total</span>
                <strong>{stats.totalPolls}</strong>
              </div>
              <div className="stat-item">
                <span>Sondages ouverts</span>
                <strong>{stats.openPolls}</strong>
              </div>
              <div className="stat-item">
                <span>Votes sondages</span>
                <strong>{stats.totalPollVotes}</strong>
              </div>
              <div className="stat-item">
                <span>Questions total</span>
                <strong>{stats.totalQuestions}</strong>
              </div>
              <div className="stat-item">
                <span>Questions en attente</span>
                <strong>{stats.pendingQuestions}</strong>
              </div>
              <div className="stat-item">
                <span>Questions approuvees</span>
                <strong>{stats.approvedQuestions}</strong>
              </div>
              <div className="stat-item">
                <span>Questions rejetees</span>
                <strong>{stats.rejectedQuestions}</strong>
              </div>
              <div className="stat-item">
                <span>Votes sur questions</span>
                <strong>{stats.totalQuestionVotes}</strong>
              </div>
            </div>
          ) : null}
        </article>
      ) : null}
    </section>
  );
}
