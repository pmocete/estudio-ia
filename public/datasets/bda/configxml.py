"""Ficheros de configuración de Hadoop de ejemplo, para imitar el trabajo «grep» de los ejemplos de Hadoop.

Escritos para Big Data Aplicado (estudio-ia). Son configuraciones válidas de un clúster pequeño,
con algún comentario, como las que hay en $HADOOP_HOME/etc/hadoop.
"""

FICHEROS = {
    "core-site.xml": """<?xml version="1.0"?>
<configuration>
  <!-- Dirección del NameNode: todos los nodos y clientes la usan -->
  <property>
    <name>fs.defaultFS</name>
    <value>hdfs://nodo1:9000</value>
  </property>
  <property>
    <name>hadoop.tmp.dir</name>
    <value>/datos/tmp</value>
  </property>
  <!-- Lo propio de HDFS (dfs.replication, dfs.blocksize…) va en hdfs-site.xml -->
</configuration>
""",
    "hdfs-site.xml": """<?xml version="1.0"?>
<configuration>
  <property>
    <name>dfs.replication</name>
    <value>3</value>
  </property>
  <property>
    <name>dfs.namenode.name.dir</name>
    <value>/datos/namenode</value>
  </property>
  <property>
    <name>dfs.datanode.data.dir</name>
    <value>/datos/datanode</value>
  </property>
  <property>
    <name>dfs.blocksize</name>
    <value>134217728</value>
  </property>
  <!-- El checkpoint del Secondary NameNode, cada hora -->
  <property>
    <name>dfs.namenode.checkpoint.period</name>
    <value>3600</value>
  </property>
  <property>
    <name>dfs.namenode.checkpoint.dir</name>
    <value>/datos/secundario</value>
  </property>
</configuration>
""",
    "yarn-site.xml": """<?xml version="1.0"?>
<configuration>
  <property>
    <name>yarn.resourcemanager.hostname</name>
    <value>nodo1</value>
  </property>
  <property>
    <name>yarn.nodemanager.aux-services</name>
    <value>mapreduce_shuffle</value>
  </property>
  <property>
    <name>yarn.nodemanager.resource.memory-mb</name>
    <value>8192</value>
  </property>
  <!-- La web del NameNode (dfs.namenode.http-address) está en el puerto 9870 -->
</configuration>
""",
    "mapred-site.xml": """<?xml version="1.0"?>
<configuration>
  <property>
    <name>mapreduce.framework.name</name>
    <value>yarn</value>
  </property>
</configuration>
""",
}
