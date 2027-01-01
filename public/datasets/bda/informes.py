"""Salidas de `hdfs dfsadmin -report` y `hdfs fsck /` de un clúster de cinco DataNodes en dos racks,
para el tema 6 de Big Data Aplicado (estudio-ia). Son inventadas, con cifras coherentes entre sí.
"""

REPORT = """Configured Capacity: 15032385536000 (13.67 TB)
Present Capacity: 14431090114560 (13.12 TB)
DFS Remaining: 3639984783360 (3.31 TB)
DFS Used: 10791105331200 (9.81 TB)
DFS Used%: 74.78%
Replicated Blocks:
	Under replicated blocks: 212
	Blocks with corrupt replicas: 0
	Missing blocks: 0
	Missing blocks (with replication factor 1): 0
	Pending deletion blocks: 0

-------------------------------------------------
Live datanodes (4):

Name: 10.0.0.11:9866 (dn1)
Hostname: dn1
Decommission Status : Normal
Configured Capacity: 4294967296000 (3.91 TB)
DFS Used: 3113851289600 (2.83 TB)
Non DFS Used: 128849018880 (120.00 GB)
DFS Remaining: 1052266987520 (980.00 GB)
DFS Used%: 72.50%
DFS Remaining%: 24.50%
Last contact: Mon Jan 11 09:42:17 CET 2027

Name: 10.0.0.12:9866 (dn2)
Hostname: dn2
Decommission Status : Normal
Configured Capacity: 4294967296000 (3.91 TB)
DFS Used: 3597035110400 (3.27 TB)
Non DFS Used: 96636764160 (90.00 GB)
DFS Remaining: 601295421440 (560.00 GB)
DFS Used%: 83.75%
DFS Remaining%: 14.00%
Last contact: Mon Jan 11 09:42:17 CET 2027

Name: 10.0.0.13:9866 (dn3)
Hostname: dn3
Decommission Status : Normal
Configured Capacity: 4294967296000 (3.91 TB)
DFS Used: 2254857830400 (2.05 TB)
Non DFS Used: 322122547200 (300.00 GB)
DFS Remaining: 1717986918400 (1.56 TB)
DFS Used%: 52.50%
DFS Remaining%: 40.00%
Last contact: Mon Jan 11 09:42:17 CET 2027

Name: 10.0.0.14:9866 (dn4)
Hostname: dn4
Decommission Status : Normal
Configured Capacity: 2147483648000 (1.95 TB)
DFS Used: 1825361100800 (1.66 TB)
Non DFS Used: 53687091200 (50.00 GB)
DFS Remaining: 268435456000 (250.00 GB)
DFS Used%: 85.00%
DFS Remaining%: 12.50%
Last contact: Mon Jan 11 09:42:17 CET 2027

Dead datanodes (1):

Name: 10.0.0.15:9866 (dn5)
Hostname: dn5
Decommission Status : Normal
Configured Capacity: 0 (0 B)
DFS Used: 0 (0 B)
Non DFS Used: 0 (0 B)
DFS Remaining: 0 (0 B)
DFS Used%: 100.00%
DFS Remaining%: 0.00%
Last contact: Mon Jan 11 09:20:03 CET 2027
"""

FSCK = """Status: HEALTHY
 Number of data-nodes:\t4
 Number of racks:\t\t2
 Total dirs:\t\t\t1873
 Total symlinks:\t\t0

Replicated Blocks:
 Total size:\t3515972845568 B
 Total files:\t18406
 Total blocks (validated):\t27341 (avg. block size 128597082 B)
 Minimally replicated blocks:\t27341 (100.0 %)
 Over-replicated blocks:\t0 (0.0 %)
 Under-replicated blocks:\t212 (0.775 %)
 Mis-replicated blocks:\t\t0 (0.0 %)
 Default replication factor:\t3
 Average block replication:\t2.992
 Missing blocks:\t\t0
 Corrupt blocks:\t\t0
 Missing replicas:\t\t212 (0.258 %)
The filesystem under path '/' is HEALTHY"""
