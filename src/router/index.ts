import { createRouter, createWebHistory } from 'vue-router'
import CropsListView from '@/views/CropsListView.vue'
import CropFormView from '@/views/CropFormView.vue'
import CropDetailView from '@/views/CropDetailView.vue'
import ConfigFormView from '@/views/ConfigFormView.vue'
import SimulationView from '@/views/SimulationView.vue'
import ResultsView from '@/views/ResultsView.vue'
import VerificationView from '@/views/VerificationView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/cultivos'
    },
    {
      path: '/cultivos',
      name: 'crops-list',
      component: CropsListView
    },
    {
      path: '/cultivos/nuevo',
      name: 'crop-create',
      component: CropFormView
    },
    {
      path: '/cultivos/:cropId/editar',
      name: 'crop-edit',
      component: CropFormView
    },
    {
      path: '/cultivos/:cropId',
      name: 'crop-detail',
      component: CropDetailView
    },
    {
      path: '/cultivos/:cropId/configuraciones/nueva',
      name: 'config-create',
      component: ConfigFormView
    },
    {
      path: '/cultivos/:cropId/configuraciones/:configId/editar',
      name: 'config-edit',
      component: ConfigFormView
    },
    {
      path: '/cultivos/:cropId/configuraciones/:configId/simulacion',
      name: 'config-simulation',
      component: SimulationView
    },
    {
      path: '/cultivos/:cropId/configuraciones/:configId/resultados',
      name: 'config-results',
      component: ResultsView
    },
    {
      path: '/verificacion',
      name: 'verification',
      component: VerificationView
    }
  ]
})

export default router
