import { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import ItemDetail from './components/ItemDetail.jsx'
import HomePage from './components/HomePage.jsx'
import AboutSection from './components/AboutSection.jsx'
import DestinationList from './components/DestinationList.jsx'
import Footer from './components/Footer.jsx'
import Navbar from './components/Navbar.jsx'
import PhotoCredits from './components/PhotoCredits.jsx'
import VisitPlanList from './components/VisitPlanList.jsx'
import { initialDestinations } from './data/destinations.js'
import { culinaryHighlights } from './data/culinary.js'
import {
  addVisitPlan,
  deleteVisitPlan,
  editVisitPlan,
  filterVisitPlans,
  getVisitPlans,
  getVisitPlanStats,
} from './api/visitPlans.js'
import './App.css'

const catalogItems = [...initialDestinations, ...culinaryHighlights]
const emptyStats = {
  totalPlans: 0,
  completedPlans: 0,
  pendingPlans: 0,
  totalParticipants: 0,
  byDestination: [],
}

function App() {
  const [visitPlans, setVisitPlans] = useState([])
  const [visitPlanStats, setVisitPlanStats] = useState(emptyStats)
  const [filters, setFilters] = useState({ destinationId: '', isCompleted: '', search: '' })
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([getVisitPlans(), getVisitPlanStats()])
      .then(([plans, stats]) => {
        if (!active) return
        setVisitPlans(plans)
        setVisitPlanStats(stats)
      })
      .catch((error) => {
        if (active) setLoadError(error.message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [])

  async function syncFromBackend(activeFilters = filters) {
    const [plans, stats] = await Promise.all([
      filterVisitPlans(activeFilters),
      getVisitPlanStats(),
    ])
    setVisitPlans(plans)
    setVisitPlanStats(stats)
    setLoadError('')
  }

  async function handleFilterPlans(nextFilters) {
    setFilters(nextFilters)
    try {
      const plans = await filterVisitPlans(nextFilters)
      setVisitPlans(plans)
      setLoadError('')
    } catch (error) {
      setLoadError(error.message)
    }
  }

  async function handleAddPlan(data) {
    await addVisitPlan(data)
    await syncFromBackend()
  }

  async function handleUpdatePlan(id, data) {
    await editVisitPlan(id, data)
    await syncFromBackend()
  }

  async function handleDeletePlan(id) {
    await deleteVisitPlan(id)
    await syncFromBackend()
  }

  return (
    <div className="site-shell">
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<HomePage destinations={initialDestinations} />} />
          <Route path="/destinasi" element={<DestinationList items={catalogItems} />} />
          <Route path="/destinasi/:slug" element={<ItemDetail items={catalogItems} itemType="wisata" />} />
          <Route path="/kuliner/:slug" element={<ItemDetail items={catalogItems} itemType="kuliner" />} />
          <Route path="/tentang" element={<AboutSection />} />
          <Route path="/kredit-foto" element={<PhotoCredits />} />
          <Route
            path="/rencana-kunjungan"
            element={
              <VisitPlanList
                items={initialDestinations}
                plans={visitPlans}
                stats={visitPlanStats}
                filters={filters}
                isLoading={isLoading}
                loadError={loadError}
                onFilterPlans={handleFilterPlans}
                onAddPlan={handleAddPlan}
                onUpdatePlan={handleUpdatePlan}
                onDeletePlan={handleDeletePlan}
              />
            }
          />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App
