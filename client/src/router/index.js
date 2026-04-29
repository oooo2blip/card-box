import { createRouter, createWebHistory } from 'vue-router'
import CardList from '../views/CardList.vue'
import CardGraph from '../views/CardGraph.vue'
import Timeline from '../views/Timeline.vue'
import DataManagement from '../views/DataManagement.vue'
import CardDetail from '../views/CardDetail.vue'

const routes = [
  {
    path: '/',
    redirect: '/cards'
  },
  {
    path: '/cards',
    name: 'CardList',
    component: CardList
  },
  {
    path: '/cards/:id',
    name: 'CardDetail',
    component: CardDetail
  },
  {
    path: '/graph',
    name: 'CardGraph',
    component: CardGraph
  },
  {
    path: '/timeline',
    name: 'Timeline',
    component: Timeline
  },
  {
    path: '/data',
    name: 'DataManagement',
    component: DataManagement
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
