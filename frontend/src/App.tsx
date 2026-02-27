import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { api, EventAccessDto, EventDto, PollDto, QuestionDto } from './api/client';
import logoImg from './images/Logo.png';
import meetingImg from './images/meeting.jpeg';
import { ParticipantPage } from './pages/ParticipantPage';

type OrganizerSharedProps = {
  events: EventDto[];
  eventId: string;
  selectedEvent: EventDto | null;
  onEventSelected: (eventId: string) => void;
  onEventCreated: (eventId: string) => void;
};

function OrganizerHomePage() {
  const navigate = useNavigate();

  return (
    <section>
      <div className="home-grid">
        <button className="nav-card active" onClick={() => navigate('/organizer/create')}>
          <h3>Creer un evenement</h3>
          <p>Configuration complete de l'evenement</p>
        </button>
        <button className="nav-card" onClick={() => navigate('/organizer/lists')}>
          <h3>Liste des questions et sondages</h3>
          <p>Gestion et moderation en direct</p>
        </button>
        <button className="nav-card" onClick={() => navigate('/organizer/stats')}>
          <h3>Statistiques</h3>
          <p>Vue des indicateurs de participation</p>
        </button>
        <button className="nav-card" onClick={() => navigate('/organizer/access')}>
          <h3>Lien et QR Code</h3>
          <p>Partage rapide vers les participants</p>
        </button>
      </div>

      <article className="home-image-card">
        <img
          className="home-image"
          src={meetingImg}
          alt="Equipe en reunion autour d'une table de travail"
        />
      </article>
    </section>
  );
}

function OrganizerCreatePage({
  events,
  eventId,
  onEventSelected,
  onEventCreated,
}: OrganizerSharedProps) {
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [allowPoll, setAllowPoll] = useState(true);
  const [allowQuestions, setAllowQuestions] = useState(true);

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

  return (
    <article className="card create-event-card">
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
          <input type="checkbox" checked={allowQuestions} onChange={(e) => setAllowQuestions(e.target.checked)} /> Activer
          les questions anonymes
        </label>
      </div>
      <div className="action-row">
        <button className="btn-success" onClick={() => void createEvent()}>
          Creer
        </button>
      </div>

      <h3>Evenement actif</h3>
      <select value={eventId} onChange={(e) => onEventSelected(e.target.value)}>
        <option value="">Selectionnez un evenement</option>
        {events.map((event) => (
          <option key={event.id} value={event.id}>
            {event.title}
          </option>
        ))}
      </select>
    </article>
  );
}

function OrganizerAccessPage({ eventId, events, onEventSelected }: OrganizerSharedProps) {
  const [access, setAccess] = useState<EventAccessDto | null>(null);

  useEffect(() => {
    if (!eventId) {
      setAccess(null);
      return;
    }
    void api.getEventAccess(eventId).then(setAccess).catch(() => setAccess(null));
  }, [eventId]);

  return (
    <article className="card">
      <h2>Lien et QR Code</h2>
      <select value={eventId} onChange={(e) => onEventSelected(e.target.value)}>
        <option value="">Selectionnez un evenement</option>
        {events.map((event) => (
          <option key={event.id} value={event.id}>
            {event.title}
          </option>
        ))}
      </select>

      {access ? (
        <div className="access-block">
          <p>
            <strong>Lien court:</strong> <a href={access.joinUrl}>{access.joinUrl}</a>
          </p>
          <p>
            <strong>Code:</strong> {access.shortCode}
          </p>
          <img src={access.qrCodeDataUrl} alt="QR code participant" className="qr-code" />
        </div>
      ) : (
        <p>Selectionnez un evenement pour afficher le lien et le QR code.</p>
      )}
    </article>
  );
}

function OrganizerListsPage({ eventId, selectedEvent, events, onEventSelected }: OrganizerSharedProps) {
  const [polls, setPolls] = useState<PollDto[]>([]);
  const [questions, setQuestions] = useState<QuestionDto[]>([]);
  const [questionText, setQuestionText] = useState('Le plan strategique 2026 est-il valide ?');
  const [pollType, setPollType] = useState<'yes_no' | 'multi' | 'scale_1_5'>('yes_no');
  const [multiOptions, setMultiOptions] = useState('Option A, Option B');

  async function loadData() {
    if (!eventId) return;
    const [pollData, questionData] = await Promise.all([api.getPolls(eventId), api.getQuestions(eventId)]);
    setPolls(pollData);
    setQuestions(questionData);
  }

  useEffect(() => {
    if (!eventId) {
      setPolls([]);
      setQuestions([]);
      return;
    }
    void loadData();
  }, [eventId]);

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
    <article className="card lists-card">
      <h2>Liste des questions et sondages</h2>
      <select value={eventId} onChange={(e) => onEventSelected(e.target.value)}>
        <option value="">Selectionnez un evenement</option>
        {events.map((event) => (
          <option key={event.id} value={event.id}>
            {event.title}
          </option>
        ))}
      </select>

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
              <button className={poll.isOpen ? 'btn-danger' : 'btn-success'} onClick={() => void setPollState(poll.id, poll.isOpen)}>
                {poll.isOpen ? 'Cloturer' : 'Ouvrir'}
              </button>
            </div>
          ))}
        </>
      ) : null}

      {selectedEvent?.allowQuestions ? (
        <>
          <h3>Questions anonymes</h3>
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
  );
}

function OrganizerStatsPage({ eventId, selectedEvent, events, onEventSelected }: OrganizerSharedProps) {
  const [polls, setPolls] = useState<PollDto[]>([]);
  const [questions, setQuestions] = useState<QuestionDto[]>([]);

  useEffect(() => {
    if (!eventId) {
      setPolls([]);
      setQuestions([]);
      return;
    }
    void Promise.all([api.getPolls(eventId), api.getQuestions(eventId)]).then(([p, q]) => {
      setPolls(p);
      setQuestions(q);
    });
  }, [eventId]);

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

  return (
    <article className="card stats-card">
      <h2>Statistiques</h2>
      <select value={eventId} onChange={(e) => onEventSelected(e.target.value)}>
        <option value="">Selectionnez un evenement</option>
        {events.map((event) => (
          <option key={event.id} value={event.id}>
            {event.title}
          </option>
        ))}
      </select>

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
  );
}

function JoinParticipantRoute() {
  const { shortCode = '' } = useParams();
  const [event, setEvent] = useState<EventDto | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!shortCode) return;
    void api
      .resolveShortCode(shortCode)
      .then((data) => {
        setEvent(data);
        setError('');
      })
      .catch(() => setError('Lien participant invalide ou evenement introuvable.'));
  }, [shortCode]);

  return (
    <>
      {error ? <p className="error-text">{error}</p> : null}
      <ParticipantPage eventId={event?.id ?? ''} event={event} />
    </>
  );
}

export function App() {
  const [events, setEvents] = useState<EventDto[]>([]);
  const [eventId, setEventId] = useState('');
  const [error, setError] = useState('');

  const selectedEvent = useMemo(() => events.find((event) => event.id === eventId) ?? null, [events, eventId]);

  async function loadEvents() {
    try {
      const data = await api.getEvents();
      setEvents(data);
      if (!eventId && data.length > 0) {
        setEventId(data[0].id);
      }
      setError('');
    } catch {
      setError('Impossible de charger les evenements. Verifiez le backend.');
    }
  }

  useEffect(() => {
    void loadEvents();

    const refreshTimer = window.setInterval(() => {
      void loadEvents();
    }, 5000);

    return () => window.clearInterval(refreshTimer);
  }, []);

  const organizerProps: OrganizerSharedProps = {
    events,
    eventId,
    selectedEvent,
    onEventSelected: setEventId,
    onEventCreated: (createdEventId: string) => {
      setEventId(createdEventId);
      void loadEvents();
    },
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-logo-wrap">
          <img src={logoImg} alt="VoteFlash" className="brand-logo" />
        </div>
        <Link to="/" className="home-link">
          Home
        </Link>
      </header>

      {error ? <p className="error-text">{error}</p> : null}

      <Routes>
        <Route path="/" element={<OrganizerHomePage />} />
        <Route path="/organizer/create" element={<OrganizerCreatePage {...organizerProps} />} />
        <Route path="/organizer/lists" element={<OrganizerListsPage {...organizerProps} />} />
        <Route path="/organizer/stats" element={<OrganizerStatsPage {...organizerProps} />} />
        <Route path="/organizer/access" element={<OrganizerAccessPage {...organizerProps} />} />
        <Route path="/join/:shortCode" element={<JoinParticipantRoute />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  );
}


